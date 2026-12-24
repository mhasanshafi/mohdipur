import zipfile, pathlib, tempfile, re, subprocess, sqlite3, sys

src = pathlib.Path("Last-Updated-Project-33A.zip")
if not src.exists():
    raise SystemExit("AUTHORITATIVE_PROJECT_ZIP_MISSING")
root = pathlib.Path(tempfile.mkdtemp(prefix="ob-finance-"))
with zipfile.ZipFile(src) as z:
    bad = z.testzip()
    if bad:
        raise SystemExit("SOURCE_ZIP_CORRUPT:" + bad)
    z.extractall(root)

def path(rel):
    p = root / rel
    if not p.exists():
        raise SystemExit("MISSING:" + rel)
    return p

wp = path("backend/OnlineBazar-Worker-Phase3.candidate.js")
pp = path("staging/company-profit.html")
payp = path("staging/payroll-management.html")
for p in (wp, pp, payp):
    b = p.read_bytes()
    backup = root / "backups" / (p.name + ".before-finance-final-20261224")
    backup.parent.mkdir(parents=True, exist_ok=True)
    backup.write_bytes(b)

w = wp.read_text(encoding="utf-8-sig")

def replace_once(s, old, new, label):
    n = s.count(old)
    if n != 1:
        raise SystemExit(f"{label}: expected 1 match, got {n}")
    return s.replace(old, new, 1)

w = replace_once(
    w,
    'if (/^\\/api\\/admin\\/payroll\\/employees\\/\\d+$/.test(path) && method === "PATCH") return "payroll.manage";',
    'if (/^\\/api\\/admin\\/payroll\\/employees\\/\\d+$/.test(path) && method === "PATCH") return "payroll.manage";\n  if (/^\\/api\\/admin\\/payroll\\/runs\\/\\d+\\/status$/.test(path) && method === "PATCH") return "payroll.manage";',
    "PAYROLL_STATUS_PERMISSION"
)
w = replace_once(
    w,
    'const payrollPaymentMatch=url.pathname.match(/^\\/api\\/admin\\/payroll\\/items\\/(\\d+)\\/payments$/);',
    'const payrollPaymentMatch=url.pathname.match(/^\\/api\\/admin\\/payroll\\/items\\/(\\d+)\\/payments$/);\n      const payrollRunStatusMatch=url.pathname.match(/^\\/api\\/admin\\/payroll\\/runs\\/(\\d+)\\/status$/);',
    "PAYROLL_STATUS_MATCHER"
)

# Add explicit, audited draft -> approved -> closed transitions.
anchor = '      if(payrollItemMatch&&request.method==="GET"){'
route = r'''      if(payrollRunStatusMatch&&request.method==="PATCH"){
        const actor=await payrollAdmin("payroll.manage");
        if(!actor) return json({success:false,message:"Payroll management permission required"},403);
        const runId=Number(payrollRunStatusMatch[1]);
        if(!Number.isSafeInteger(runId)||runId<1) return json({success:false,message:"Invalid payroll run ID"},400);
        const body=await readJson(request),target=String(body.status||"");
        if(!["approved","closed"].includes(target)) return json({success:false,message:"Target status must be approved or closed"},400);
        const run=await env.DB.prepare("SELECT id,period_month,status FROM payroll_runs WHERE id=?").bind(runId).first();
        if(!run) return json({success:false,message:"Payroll run not found"},404);
        const expected=target==="approved"?"draft":"approved";
        if(run.status!==expected) return json({success:false,message:"Only a "+expected+" payroll run can be "+target},409);
        const count=await env.DB.prepare("SELECT COUNT(*) AS n FROM payroll_items WHERE run_id=?").bind(runId).first();
        if(!Number(count?.n||0)) return json({success:false,message:"An empty payroll run cannot be approved"},409);
        if(target==="closed"){
          const unpaid=await env.DB.prepare("SELECT COUNT(*) AS n FROM payroll_items i WHERE i.run_id=? AND i.net_salary>COALESCE((SELECT SUM(p.amount) FROM payroll_payments p WHERE p.payroll_item_id=i.id),0)+0.0001").bind(runId).first();
          if(Number(unpaid?.n||0)>0) return json({success:false,message:"All payroll balances must be paid before closing the run"},409);
        }
        const updated=await env.DB.prepare("UPDATE payroll_runs SET status=? WHERE id=? AND status=? RETURNING id,period_month,status,created_at").bind(target,runId,expected).first();
        if(!updated) return json({success:false,message:"Payroll run changed; refresh and try again"},409);
        await env.DB.prepare("INSERT INTO payroll_audit(actor_user_id,entity_type,entity_id,action,before_json,after_json) VALUES(?,'run',?,?,?,?)").bind(Number(actor.sub),runId,"status_"+target,JSON.stringify(run),JSON.stringify(updated)).run();
        return json({success:true,run:updated});
      }

'''
if w.count(anchor) != 1:
    raise SystemExit("PAYROLL_STATUS_ROUTE_INSERT_POINT")
w = w.replace(anchor, route + anchor, 1)

# Date-aware P&L: only source-ledger revenue, commission costs and expense rows inside selected period.
pat = re.compile(r'      if\(url\.pathname==="\/api\/admin\/company-profit" && request\.method==="GET"\)\{[\s\S]*?\n      \}', re.M)
m = pat.search(w)
if not m:
    raise SystemExit("PROFIT_ROUTE_NOT_FOUND")
profit_route = r'''      if(url.pathname==="/api/admin/company-profit" && request.method==="GET"){
        if(!(await isAdmin("pages.company_profit.view"))) return json({success:false,message:"Company finance access required"},403);
        const from=String(url.searchParams.get("from")||""),to=String(url.searchParams.get("to")||"");
        const validDate=v=>!v||(/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v+"T00:00:00Z"))&&new Date(v+"T00:00:00Z").toISOString().slice(0,10)===v);
        if(!validDate(from)||!validDate(to)||(from&&to&&from>to)) return json({success:false,message:"Use valid dates and ensure From date is not after To date"},400);
        const start=from||"0001-01-01",end=to||"9999-12-31";
        const [revenue,rider,expenses,rows,categoryRows]=await Promise.all([
          env.DB.prepare("SELECT COALESCE(SUM(commission_amount),0) AS platform_commission_revenue,COALESCE(SUM(gross_amount),0) AS eligible_vendor_sales,COUNT(*) AS ledger_rows FROM vendor_earnings_ledger WHERE earning_date>=? AND earning_date<=?").bind(start,end).first(),
          env.DB.prepare("SELECT COALESCE((SELECT SUM(commission_amount) FROM delivery_commissions WHERE substr(COALESCE(earned_at,created_at),1,10)>=? AND substr(COALESCE(earned_at,created_at),1,10)<=?),0) AS rider_commissions,COALESCE((SELECT SUM(bonus_amount) FROM rider_weekly_bonuses WHERE status!='rejected' AND week_end>=? AND week_end<=?),0) AS rider_bonuses,COALESCE((SELECT SUM(bonus_amount) FROM rider_weekly_bonuses WHERE status='pending' AND week_end>=? AND week_end<=?),0) AS pending_rider_bonuses,COALESCE((SELECT SUM(bonus_amount) FROM rider_weekly_bonuses WHERE status='approved' AND week_end>=? AND week_end<=?),0) AS approved_unpaid_bonuses").bind(start,end,start,end,start,end,start,end).first(),
          env.DB.prepare("SELECT COALESCE(SUM(amount),0) AS operating_expenses,COUNT(*) AS expense_count FROM company_expenses WHERE deleted_at IS NULL AND expense_date>=? AND expense_date<=?").bind(start,end).first(),
          env.DB.prepare("SELECT id,expense_date,category,amount,description,reference,created_by,updated_by,created_at,updated_at FROM company_expenses WHERE deleted_at IS NULL AND expense_date>=? AND expense_date<=? ORDER BY expense_date DESC,id DESC LIMIT 500").bind(start,end).all(),
          env.DB.prepare("SELECT category,COALESCE(SUM(amount),0) AS total,COUNT(*) AS count FROM company_expenses WHERE deleted_at IS NULL AND expense_date>=? AND expense_date<=? GROUP BY category ORDER BY total DESC").bind(start,end).all()
        ]);
        const commission=Number(revenue?.platform_commission_revenue||0),riderCommission=Number(rider?.rider_commissions||0),riderBonus=Number(rider?.rider_bonuses||0),riderCost=Math.round((riderCommission+riderBonus)*100)/100,operating=Number(expenses?.operating_expenses||0),gross=Math.round((commission-riderCost)*100)/100,net=Math.round((gross-operating)*100)/100;
        return json({success:true,summary:{platform_commission_revenue:commission,eligible_vendor_sales:Number(revenue?.eligible_vendor_sales||0),vendor_ledger_rows:Number(revenue?.ledger_rows||0),rider_commissions:riderCommission,rider_bonuses:riderBonus,pending_rider_bonuses:Number(rider?.pending_rider_bonuses||0),approved_unpaid_bonuses:Number(rider?.approved_unpaid_bonuses||0),rider_fulfilment_cost:riderCost,gross_profit:gross,operating_expenses:operating,expense_count:Number(expenses?.expense_count||0),net_profit:net,net_profit_margin:commission>0?Math.round(net/commission*10000)/100:null,period:from||to?(from||"Start")+" to "+(to||"Today"):"lifetime",from:from||null,to:to||null},expenses:rows.results||[],expense_categories:categoryRows.results||[]});
      }'''
w = w[:m.start()] + profit_route + w[m.end():]
wp.write_text(w, encoding="utf-8")

# P&L page enhancements.
h = pp.read_text(encoding="utf-8-sig")
h = h.replace('let lang=localStorage.getItem("onlinebazar_language")||"bn",data=null,editingId=null;',
              'let lang=localStorage.getItem("onlinebazar_language")||"bn",data=null,editingId=null,dateFrom="",dateTo="";')
h = h.replace('cats=["hosting","marketing","office_rent"', 'cats=["hosting","marketing","salary","office_rent"')
h = h.replace('refresh:"রিফ্রেশ",revenue:', 'refresh:"রিফ্রেশ",period:"রিপোর্টের সময়সীমা",from:"শুরুর তারিখ",to:"শেষ তারিখ",apply:"হিসাব দেখুন",resetPeriod:"সব সময়",export:"Excel/CSV ডাউনলোড",revenue:')
h = h.replace('refresh:"Refresh",revenue:', 'refresh:"Refresh",period:"Report period",from:"From date",to:"To date",apply:"Apply period",resetPeriod:"Lifetime",export:"Download CSV",revenue:')
h = h.replace('let h=\'<section class="panel"><div class="head"><div><div class="sub">Lifetime ledger totals · \'+esc(s.period)+\'</div>',
              'let h=\'<section class="panel"><div class="toolbar" style="margin-bottom:14px;flex-wrap:wrap"><label>\'+t("from")+\' <input type="date" id="dateFrom" value="\'+esc(dateFrom)+\'"></label><label>\'+t("to")+\' <input type="date" id="dateTo" value="\'+esc(dateTo)+\'"></label><button class="btn primary" id="applyPeriod">\'+t("apply")+\'</button><button class="btn" id="resetPeriod">\'+t("resetPeriod")+\'</button><button class="btn" id="exportFinance">\'+t("export")+\'</button></div><div class="head"><div><div class="sub">\'+t("period")+\' · \'+esc(s.period)+\'</div>')
h = h.replace('document.getElementById("refresh").onclick=load;',
              'document.getElementById("refresh").onclick=load;document.getElementById("applyPeriod").onclick=()=>{dateFrom=document.getElementById("dateFrom").value;dateTo=document.getElementById("dateTo").value;if(dateFrom&&dateTo&&dateFrom>dateTo){alert(lang==="bn"?"শুরুর তারিখ শেষ তারিখের পরে হতে পারে না":"From date cannot be after To date");return}load()};document.getElementById("resetPeriod").onclick=()=>{dateFrom="";dateTo="";load()};document.getElementById("exportFinance").onclick=exportFinance;')
h = h.replace('async function load(){C.innerHTML=\'<div class="notice">\'+t("loading")+\'</div>\';try{data=await api("/api/admin/company-profit");render();',
              'function exportFinance(){if(!data)return;const rows=[["Date","Category","Description","Amount","Reference"],...(data.expenses||[]).map(x=>[x.expense_date,x.category,x.description,x.amount,x.reference||""])];const csv="\\ufeff"+rows.map(r=>r.map(v=>\'"\'+String(v??"").replace(/"/g,\'""\')+\'"\').join(",")).join("\\r\\n");const blob=new Blob([csv],{type:"text/csv;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="OnlineBazar-Finance-"+(dateFrom||"start")+"-"+(dateTo||"today")+".csv";a.click();URL.revokeObjectURL(url)}\nasync function load(){C.innerHTML=\'<div class="notice">\'+t("loading")+\'</div>\';try{const q=new URLSearchParams();if(dateFrom)q.set("from",dateFrom);if(dateTo)q.set("to",dateTo);data=await api("/api/admin/company-profit"+(q.toString()?"?"+q.toString():""));render();')
if 'id="applyPeriod"' not in h or 'function exportFinance()' not in h:
    raise SystemExit("PROFIT_UI_PATCH_FAILED")
pp.write_text(h, encoding="utf-8")

# Payroll page: auditable approval and close controls.
p = payp.read_text(encoding="utf-8-sig")
p = p.replace('<div class="sub" id="runStatus">Payroll তৈরি হয়নি</div></div><span class="tag" id="itemCount">0</span>',
              '<div class="sub" id="runStatus">Payroll তৈরি হয়নি</div><div class="toolbar" id="runActions"></div></div><span class="tag" id="itemCount">0</span>')
p = p.replace('refresh:"রিফ্রেশ",generate:', 'refresh:"রিফ্রেশ",approveRun:"Payroll অনুমোদন",closeRun:"Payroll বন্ধ করুন",confirmApprove:"এই Payroll অনুমোদন করবেন?",confirmClose:"সব বেতন পরিশোধ হয়েছে। Payroll বন্ধ করবেন?",runApproved:"Payroll অনুমোদিত হয়েছে",runClosed:"Payroll বন্ধ হয়েছে",generate:')
p = p.replace('refresh:"Refresh",generate:', 'refresh:"Refresh",approveRun:"Approve payroll",closeRun:"Close payroll",confirmApprove:"Approve this payroll run?",confirmClose:"All salaries are paid. Close this payroll run?",runApproved:"Payroll approved",runClosed:"Payroll closed",generate:')
old = '$("itemCount").textContent=items.length+" "+t("employees");$("runStatus").textContent=state.run?state.run.period_month+" · "+state.run.status:t("noRun");$("payrollRows").innerHTML='
new = '$("itemCount").textContent=items.length+" "+t("employees");$("runStatus").textContent=state.run?state.run.period_month+" · "+state.run.status:t("noRun");$("runActions").innerHTML=state.run&&state.run.status==="draft"?\'<button class="btn primary" id="approveRun">\'+t("approveRun")+\'</button>\':state.run&&state.run.status==="approved"?\'<button class="btn danger" id="closeRun">\'+t("closeRun")+\'</button>\':"";if($("approveRun"))$("approveRun").onclick=()=>changeRunStatus("approved");if($("closeRun"))$("closeRun").onclick=()=>changeRunStatus("closed");$("payrollRows").innerHTML='
if p.count(old) != 1:
    raise SystemExit("PAYROLL_RENDER_PATCH_POINT")
p = p.replace(old, new, 1)
p = p.replace('async function load(){state.month=',
              'async function changeRunStatus(status){const key=status==="approved"?"confirmApprove":"confirmClose";if(!confirm(t(key)))return;try{await api("/api/admin/payroll/runs/"+state.run.id+"/status",{method:"PATCH",body:JSON.stringify({status})});await load();setStatus(t(status==="approved"?"runApproved":"runClosed"))}catch(e){setStatus(e.message,true)}}\nasync function load(){state.month=')
if 'id="runActions"' not in p or 'function changeRunStatus(status)' not in p:
    raise SystemExit("PAYROLL_UI_PATCH_FAILED")
payp.write_text(p, encoding="utf-8")

# Syntax checks.
r = subprocess.run(["node", "--check", str(wp)], capture_output=True, text=True)
if r.returncode:
    print(r.stdout, r.stderr)
    raise SystemExit("WORKER_JS_SYNTAX_FAIL")
for page in (pp, payp):
    html = page.read_text()
    if not html.lstrip().lower().startswith("<!doctype html>") or not html.rstrip().endswith("</html>"):
        raise SystemExit("HTML_STRUCTURE_FAIL:" + page.name)
    for i, js in enumerate(re.findall(r"<script>([\s\S]*?)</script>", html, re.I)):
        jsfile = pathlib.Path(tempfile.gettempdir()) / ("ob-check-" + page.stem + f"-inline-{i}.js")
        jsfile.write_text(js)
        r = subprocess.run(["node", "--check", str(jsfile)], capture_output=True, text=True)
        if r.returncode:
            print(r.stdout, r.stderr)
            raise SystemExit("PAGE_JS_SYNTAX_FAIL:" + page.name)

# Isolated migration + payment-trigger test (no live DB is touched).
db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE users(id INTEGER PRIMARY KEY); INSERT INTO users VALUES(1);
CREATE TABLE company_expenses(id INTEGER PRIMARY KEY AUTOINCREMENT,expense_date TEXT,category TEXT,amount REAL,description TEXT,reference TEXT,created_by INTEGER,updated_by INTEGER);
CREATE TABLE company_expense_audit(id INTEGER PRIMARY KEY AUTOINCREMENT,expense_id INTEGER,actor_user_id INTEGER,action TEXT,before_json TEXT,after_json TEXT,occurred_at TEXT DEFAULT CURRENT_TIMESTAMP);
""")
db.executescript(path("migrations/staging/0027_payroll_management.sql").read_text())
db.execute("INSERT INTO payroll_employees(employee_code,full_name,job_title,join_date,salary_type,monthly_salary,created_by,updated_by) VALUES('QA-1','QA Employee','Tester','2026-01-01','monthly',1000,1,1)")
db.execute("INSERT INTO payroll_runs(period_month,created_by) VALUES('2026-01',1)")
db.execute("INSERT INTO payroll_items(run_id,employee_id,salary_type,monthly_salary,base_earning,gross_salary,net_salary) VALUES(1,1,'monthly',1000,1000,1000,1000)")
db.execute("INSERT INTO payroll_payments(payroll_item_id,amount,payment_method,transaction_reference,paid_by) VALUES(1,250,'cash','QA-PAY-1',1)")
assert db.execute("SELECT COUNT(*) FROM company_expenses WHERE category='salary'").fetchone()[0] == 1
assert db.execute("SELECT expense_id FROM payroll_payments").fetchone()[0] == 1
assert db.execute("SELECT COUNT(*) FROM company_expense_audit").fetchone()[0] == 1
print("PAYROLL_TRIGGER_ONE_PAYMENT_ONE_EXPENSE_PASS")

# Check output and create one final candidate archive only after all checks pass.
out = pathlib.Path("OnlineBazar-Project-33A-Finance-Complete.zip")
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED, compresslevel=8) as z:
    for f in root.rglob("*"):
        if f.is_file():
            z.write(f, f.relative_to(root).as_posix())
with zipfile.ZipFile(out) as z:
    bad = z.testzip()
    if bad:
        raise SystemExit("OUTPUT_ZIP_CORRUPT:" + bad)
    names = z.namelist()
    for required in (
        "staging/company-profit.html",
        "staging/payroll-management.html",
        "backend/OnlineBazar-Worker-Phase3.candidate.js",
        "backups/company-profit.html.before-finance-final-20261224",
        "backups/payroll-management.html.before-finance-final-20261224",
    ):
        if required not in names:
            raise SystemExit("OUTPUT_MISSING:" + required)
print("FINANCE_FINAL_ZIP_READY", out, out.stat().st_size)
