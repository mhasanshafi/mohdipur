-- OnlineBazar Payroll Management: employee salary structures, monthly runs, payslips and actual payments.
CREATE TABLE IF NOT EXISTS payroll_employees (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 employee_code TEXT NOT NULL UNIQUE,
 full_name TEXT NOT NULL,
 job_title TEXT NOT NULL,
 phone TEXT,
 email TEXT,
 join_date TEXT NOT NULL,
 salary_type TEXT NOT NULL CHECK(salary_type IN ('monthly','daily','commission')),
 monthly_salary REAL NOT NULL DEFAULT 0 CHECK(monthly_salary>=0),
 daily_rate REAL NOT NULL DEFAULT 0 CHECK(daily_rate>=0),
 commission_rate REAL NOT NULL DEFAULT 0 CHECK(commission_rate>=0 AND commission_rate<=100),
 status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','inactive')),
 notes TEXT,
 created_by INTEGER NOT NULL REFERENCES users(id),
 updated_by INTEGER NOT NULL REFERENCES users(id),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_payroll_employees_status_name ON payroll_employees(status,full_name);
CREATE TABLE IF NOT EXISTS payroll_runs (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 period_month TEXT NOT NULL UNIQUE CHECK(length(period_month)=7),
 status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','approved','closed')),
 created_by INTEGER NOT NULL REFERENCES users(id),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS payroll_items (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 run_id INTEGER NOT NULL REFERENCES payroll_runs(id),
 employee_id INTEGER NOT NULL REFERENCES payroll_employees(id),
 salary_type TEXT NOT NULL CHECK(salary_type IN ('monthly','daily','commission')),
 monthly_salary REAL NOT NULL DEFAULT 0,
 daily_rate REAL NOT NULL DEFAULT 0,
 commission_rate REAL NOT NULL DEFAULT 0,
 days_worked REAL NOT NULL DEFAULT 0,
 commission_basis REAL NOT NULL DEFAULT 0,
 base_earning REAL NOT NULL DEFAULT 0,
 bonus_type TEXT CHECK(bonus_type IS NULL OR bonus_type IN ('annual','eid','festival','monthly','sales','commission','other')),
 bonus_amount REAL NOT NULL DEFAULT 0,
 overtime_hours REAL NOT NULL DEFAULT 0,
 overtime_rate REAL NOT NULL DEFAULT 0,
 overtime_amount REAL NOT NULL DEFAULT 0,
 allowance_amount REAL NOT NULL DEFAULT 0,
 deduction_amount REAL NOT NULL DEFAULT 0,
 advance_deduction REAL NOT NULL DEFAULT 0,
 gross_salary REAL NOT NULL DEFAULT 0,
 net_salary REAL NOT NULL DEFAULT 0,
 notes TEXT,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE(run_id,employee_id)
);
CREATE INDEX IF NOT EXISTS idx_payroll_items_run ON payroll_items(run_id,employee_id);
CREATE TABLE IF NOT EXISTS payroll_payments (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 payroll_item_id INTEGER NOT NULL REFERENCES payroll_items(id),
 amount REAL NOT NULL CHECK(amount>0),
 payment_method TEXT NOT NULL CHECK(payment_method IN ('cash','bank_transfer','bkash','nagad','rocket')),
 transaction_reference TEXT NOT NULL,
 paid_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 paid_by INTEGER NOT NULL REFERENCES users(id),
 notes TEXT,
 expense_id INTEGER UNIQUE REFERENCES company_expenses(id)
);
CREATE INDEX IF NOT EXISTS idx_payroll_payments_item ON payroll_payments(payroll_item_id,paid_at DESC);
CREATE TABLE IF NOT EXISTS payroll_audit (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 actor_user_id INTEGER NOT NULL REFERENCES users(id),
 entity_type TEXT NOT NULL CHECK(entity_type IN ('employee','run','item','payment')),
 entity_id INTEGER NOT NULL,
 action TEXT NOT NULL,
 before_json TEXT,
 after_json TEXT,
 occurred_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_payroll_audit_entity ON payroll_audit(entity_type,entity_id,occurred_at DESC);
-- Each actual payroll disbursement automatically creates exactly one Salary expense in Company P&L.
CREATE TRIGGER IF NOT EXISTS trg_payroll_payment_company_expense
AFTER INSERT ON payroll_payments
BEGIN
 INSERT INTO company_expenses(expense_date,category,amount,description,reference,created_by,updated_by)
 VALUES(date(NEW.paid_at),'salary',NEW.amount,
  'Payroll salary payment — ' || (SELECT e.full_name FROM payroll_items i JOIN payroll_employees e ON e.id=i.employee_id WHERE i.id=NEW.payroll_item_id) || ' (' || (SELECT r.period_month FROM payroll_items i JOIN payroll_runs r ON r.id=i.run_id WHERE i.id=NEW.payroll_item_id) || ')',
  NEW.transaction_reference,NEW.paid_by,NEW.paid_by);
 UPDATE payroll_payments SET expense_id=last_insert_rowid() WHERE id=NEW.id;
 INSERT INTO company_expense_audit(expense_id,actor_user_id,action,after_json)
 SELECT expense_id,NEW.paid_by,'created',json_object('category','salary','amount',NEW.amount,'description','Payroll salary payment','reference',NEW.transaction_reference)
 FROM payroll_payments WHERE id=NEW.id;
END;
