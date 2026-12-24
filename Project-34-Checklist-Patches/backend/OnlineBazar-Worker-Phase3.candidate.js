export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";
    const allowedOrigins = String(env.STAGING_ALLOWED_ORIGINS || "")
      .split(",")
      .map(value => value.trim())
      .filter(Boolean);
    const isStagingPagesPreview = /^https:\/\/[a-z0-9-]+\.onlinebazar-staging\.pages\.dev$/i.test(origin);
    const originAllowed = Boolean(origin) && (allowedOrigins.includes(origin) || isStagingPagesPreview);
    const headers = {
      "Content-Type": "application/json",
      "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization, Idempotency-Key",
      "Vary": "Origin"
    };
    if (originAllowed) {
      headers["Access-Control-Allow-Origin"] = origin;
    }

    const json = (data, status = 200) =>
      Response.json(data, { status, headers });

    // Bound and validate JSON request bodies before parsing, including chunked uploads.
    class RequestBodyError extends Error {
      constructor(code) { super(code); this.code = code; }
    }
    const readJson = async (req) => {
      const maxBytes = 64 * 1024;
      const declaredLength = Number(req.headers.get("Content-Length") || 0);
      if (declaredLength > maxBytes) throw new RequestBodyError("too_large");
      if (!req.body) throw new RequestBodyError("invalid_json");
      const reader = req.body.getReader();
      const chunks = [];
      let total = 0;
      while (true) {
        const part = await reader.read();
        if (part.done) break;
        total += part.value.byteLength;
        if (total > maxBytes) {
          try { await reader.cancel(); } catch (_) {}
          throw new RequestBodyError("too_large");
        }
        chunks.push(part.value);
      }
      const bytes = new Uint8Array(total);
      let offset = 0;
      for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
      let parsed;
      try { parsed = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)); }
      catch (_) { throw new RequestBodyError("invalid_json"); }
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new RequestBodyError("invalid_json");
      return parsed;
    };
    const bodyErrorResponse = (error) => {
      if (error?.code === "too_large") return json({success:false,message:"Request body exceeds the 64 KB limit"},413);
      if (error?.code === "invalid_json") return json({success:false,message:"A valid JSON object is required"},400);
      return null;
    };

    if (request.method === "OPTIONS") {
      if (origin && !originAllowed) {
        return new Response(null, { status: 403, headers });
      }
      return new Response(null, { headers });
    }

    // PUBLIC PAYMENT METHOD CATALOG: COD is the only active method.
    // Upcoming methods are display-only and cannot be used to create a payable transaction.
    if (url.pathname === "/api/payment-methods" && request.method === "GET") {
      return json({
        success: true,
        currency: "BDT",
        methods: [
          { code: "cod", name: "Cash on Delivery", label_bn: "\u0995\u09cd\u09af\u09be\u09b6 \u0985\u09a8 \u09a1\u09c7\u09b2\u09bf\u09ad\u09be\u09b0\u09bf", status: "available", available: true },
          { code: "bkash", name: "bKash", label_bn: "\u09ac\u09bf\u0995\u09be\u09b6", status: "upcoming", available: false },
          { code: "nagad", name: "Nagad", label_bn: "\u09a8\u0997\u09a6", status: "upcoming", available: false },
          { code: "rocket", name: "Rocket", label_bn: "\u09b0\u0995\u09c7\u099f", status: "upcoming", available: false },
          { code: "bank", name: "Bank Account", label_bn: "\u09ac\u09cd\u09af\u09be\u0982\u0995 \u0985\u09cd\u09af\u09be\u0995\u09be\u0989\u09a8\u09cd\u099f", status: "upcoming", available: false }
        ]
      });
    }

    try {
      if (!env.DB) {
        return json({
          success: false,
          message: "Database binding DB is missing"
        }, 500);
      }

      
      // ADMIN AUTHENTICATION
      
const ADMIN_PAGE_ACCESS_REQUEST_KEYS = ["pages.company_profit.view","pages.payroll.view","pages.earnings.view","pages.orders.view","pages.products.view","pages.bank.view","pages.buyers.view","pages.cod.view","pages.delivery_report.view","pages.hr.view","pages.marketing.view","pages.sales.view","pages.staff.view","pages.transport.view","pages.payment_history.view","pages.product_approval.view","pages.rider_approval.view","pages.rider_assign.view","pages.riders.view","pages.rider_earnings.view","pages.staff_assign.view","pages.vendors.view",
  "staff.history.view",
  "history.delivery.view",
  "history.buyer.view",
  "history.vendor.view",];

const ADMIN_PERMISSION_KEYS = [
  "riders.manage","payroll.manage","company_profit.manage","riders.earnings.view","riders.audit.view","buyers.view","accounts.manage","accounts.create","accounts.delete","history.delivery.view","history.vendor.view","history.buyer.view",
  "delivery.daily_report","vendors.view","vendors.manage","delivery.assign",
  "riders.payout","cod.view","cod.verify","payments.view","payments.manage",
  "orders.all.view","orders.pending.view","orders.update",
  "products.view","products.approve","products.manage","staff.access.review","staff.team.assign",
  "pages.company_profit.view", "pages.payroll.view", "pages.earnings.view", "pages.orders.view", "pages.products.view", "pages.bank.view", "pages.buyers.view", "pages.cod.view", "pages.delivery_report.view", "pages.hr.view", "pages.marketing.view", "pages.sales.view", "pages.staff.view", "pages.transport.view", "pages.payment_history.view", "pages.product_approval.view", "pages.rider_approval.view", "pages.rider_assign.view", "pages.riders.view", "pages.rider_earnings.view", "pages.staff_assign.view", "pages.vendors.view",
  "staff.history.view",
];

const requiredAdminPermission = () => {
  const path = url.pathname;
  const method = request.method;
  if (/^\/api\/admin\/products\/\d+$/.test(path) && method === "PATCH") return "products.manage";
  if (path === "/api/admin/products" && method === "GET") return "products.view";
  if (/^\/api\/admin\/products\/\d+\/status$/.test(path) && method === "PATCH") return "products.approve";
  if (path === "/api/admin/company-profit" && method === "GET") return "pages.company_profit.view";
  if (path === "/api/admin/company-expenses" && method === "POST") return "company_profit.manage";
  if (/^\/api\/admin\/company-expenses\/[0-9]+$/.test(path) && ["PATCH","DELETE"].includes(method)) return "company_profit.manage";
  if (path === "/api/admin/payroll" && method === "GET") return "pages.payroll.view";
  if (path === "/api/admin/payroll/employees" && method === "GET") return "pages.payroll.view";
  if (path === "/api/admin/payroll/employees" && method === "POST") return "payroll.manage";
  if (/^\/api\/admin\/payroll\/employees\/\d+$/.test(path) && method === "PATCH") return "payroll.manage";
  if (/^\/api\/admin\/payroll\/runs\/\d+\/status$/.test(path) && method === "PATCH") return "payroll.manage";
  if (path === "/api/admin/payroll/runs" && method === "GET") return "pages.payroll.view";
  if (path === "/api/admin/payroll/runs" && method === "POST") return "payroll.manage";
  if (/^\/api\/admin\/payroll\/items\/\d+$/.test(path) && method === "GET") return "pages.payroll.view";
  if (/^\/api\/admin\/payroll\/items\/\d+$/.test(path) && method === "PATCH") return "payroll.manage";
  if (/^\/api\/admin\/payroll\/items\/\d+\/payments$/.test(path) && method === "POST") return "payroll.manage";
  if (path === "/api/admin/orders/pending-delivery-count" && method === "GET") return "orders.all.view";
  if (path === "/api/admin/orders" && method === "GET") return url.searchParams.get("scope")==="pending" ? "orders.pending.view" : "orders.all.view";
  if (/^\/api\/admin\/orders\/\d+\/status$/.test(path) && method === "PATCH") return "orders.update";
  if (path === "/api/admin/buyer-profiles" && method === "GET") return "buyers.view";
  if (path === "/api/admin/vendor-profiles" && method === "GET") return "vendors.view";
  if (path === "/api/admin/vendor-management" && method === "GET") return "vendors.view";
  if (/^\/api\/admin\/vendor-management\/\d+$/.test(path) && method === "GET") return "vendors.view";
  if (/^\/api\/admin\/vendor-profiles\/\d+\/status$/.test(path) && method === "PATCH") return "vendors.manage";
  if (path === "/api/admin/delivery-profiles" && method === "GET") return "riders.manage";
  if (/^\/api\/admin\/delivery-profiles\/\d+\/status$/.test(path) && method === "PATCH") return "riders.manage";
  if (path === "/api/admin/delivery-assignment-options" && method === "GET") return "delivery.assign";
  if (path === "/api/admin/orders/assign-delivery" && method === "POST") return "delivery.assign";
  if (path === "/api/admin/delivery-collections" && method === "GET") return "cod.view";
  if (/^\/api\/admin\/delivery-collections\/\d+\/status$/.test(path) && method === "PATCH") return "cod.verify";
  if (path === "/api/admin/payments" && method === "GET") return "payments.view";
  if (["/api/admin/payment-transactions","/api/admin/payment-refunds","/api/admin/payment-reconciliation"].includes(path) && method === "GET") return "payments.view";
  if (["/api/admin/bank/summary","/api/admin/bank/accounts","/api/admin/bank/transactions","/api/admin/bank/reconciliation","/api/admin/bank/audit"].includes(path) && method === "GET") return "payments.view";
  if (["/api/admin/bank/accounts","/api/admin/bank/transactions","/api/admin/bank/reconciliation"].includes(path) && method === "POST") return "payments.manage";
  if (/^\/api\/admin\/bank\/accounts\/\d+$/.test(path) && method === "PATCH") return "payments.manage";
  if (/^\/api\/admin\/bank\/transactions\/\d+\/(verify|reject)$/.test(path) && method === "POST") return "payments.manage";
  if (path === "/api/admin/delivery-earnings" && method === "GET") return "riders.earnings.view";
  if (path === "/api/admin/delivery-payouts" && method === "POST") return "riders.payout";
  if (path === "/api/admin/riders" && method === "GET") return "riders.manage";
  if (new RegExp("^/api/admin/riders/[0-9]+/details$").test(path) && method === "GET") {
    const section=url.searchParams.get("section")||"summary";
    return section==="audit" ? "riders.audit.view" : section==="commissions" ? "riders.earnings.view" : section==="payouts" ? "riders.payout" : section==="cod" ? "cod.view" : "riders.manage";
  }
  if (path === "/api/admin/delivery-daily-overview" && method === "GET") return "delivery.daily_report";
  if (path === "/api/admin/staff-access-requests" && method === "GET") return "staff.access.review";
  if (/^\/api\/admin\/staff-access-requests\/\d+$/.test(path) && method === "PATCH") return "staff.access.review";
  if (path === "/api/admin/staff-assignments" && ["GET","POST","DELETE"].includes(method)) return "staff.team.assign";
  if (path === "/api/admin/accounts" && method === "GET") return "accounts.manage";
  if (path === "/api/admin/accounts" && method === "POST") return "accounts.create";
  if (/^\/api\/admin\/accounts\/\d+$/.test(path) && method === "PATCH") return "accounts.manage";
  if (/^\/api\/admin\/accounts\/\d+$/.test(path) && method === "DELETE") return "accounts.delete";
  if (path === "/api/admin/profile-history/delivery" && method === "GET") return "history.delivery.view";
  if (path === "/api/admin/profile-history/vendors" && method === "GET") return "history.vendor.view";
  if (path === "/api/admin/profile-history/buyers" && method === "GET") return "history.buyer.view";
  if (path === "/api/admin/history/delivery" && method === "GET") return "history.delivery.view";
  if (path === "/api/admin/history/vendors" && method === "GET") return "history.vendor.view";
  if (path === "/api/admin/history/buyers" && method === "GET") return "history.buyer.view";
  if (path === "/api/admin/cancelled-orders" && method === "GET") return "orders.all.view";
  return null;
};

const getAdminAccess = async (userId) => env.DB.prepare(`
  SELECT user_id,admin_type,parent_super_admin_id,permissions_json,is_active
  FROM admin_access WHERE user_id=? LIMIT 1
`).bind(userId).first();
const isKnownAdminType = value => value === "super_admin" || value === "additional_admin";

// A granted write/operational permission includes the read access required to
// complete that same module workflow. It never grants access to another module.
const ADMIN_PERMISSION_DEPENDENCIES = {
  "accounts.create": ["accounts.manage"],
  "accounts.delete": ["accounts.manage"],
  "vendors.manage": ["vendors.view"],
  "products.approve": ["products.view"],
  "products.manage": ["products.view"],
  "orders.update": ["orders.all.view", "orders.pending.view"],
  "cod.verify": ["cod.view"],
  "payments.manage": ["payments.view"],
  "riders.payout": ["riders.earnings.view"],
  "pages.earnings.view": ["riders.earnings.view"],
  "pages.payroll.view": ["payroll.manage"],
  "pages.company_profit.view": ["company_profit.manage"],
  "pages.orders.view": ["orders.all.view", "orders.pending.view"],
  "pages.products.view": ["products.view"],
  "pages.bank.view": ["payments.view"],
  "pages.buyers.view": ["buyers.view"],
  "pages.cod.view": ["cod.view"],
  "pages.delivery_report.view": ["delivery.daily_report"],
  "pages.hr.view": ["accounts.manage"],
  "pages.marketing.view": ["accounts.manage"],
  "pages.sales.view": ["orders.all.view"],
  "pages.staff.view": ["staff.access.review", "staff.team.assign", "staff.history.view"],
  "pages.staff_assign.view": ["staff.team.assign"],
  "pages.transport.view": ["accounts.manage"],
  "pages.payment_history.view": ["payments.view"],
  "pages.product_approval.view": ["products.view", "products.approve"],
  "pages.rider_approval.view": ["riders.manage"],
  "pages.rider_assign.view": ["delivery.assign"],
  "pages.riders.view": ["riders.manage"],
  "pages.rider_earnings.view": ["riders.earnings.view"],
  "pages.vendors.view": ["vendors.view"],
};
const hasAdminPermission = (permissions, permission) =>
  permissions.includes(permission) ||
  Object.entries(ADMIN_PERMISSION_DEPENDENCIES).some(([granted, dependencies]) =>
    permissions.includes(granted) && dependencies.includes(permission)
  );

const isSuperAdmin = async () => {
  const auth = await readAuthToken();
  if (!auth || auth.role !== "admin") return false;
  const row = await getAdminAccess(auth.sub);
  return Boolean(row && Number(row.is_active) === 1 && row.admin_type === "super_admin");
};

const isAdmin = async (permission = requiredAdminPermission()) => {
  const auth = await readAuthToken();
  if (!auth) return false;

  // Approved employee grants unlock only explicitly mapped admin modules.
  // Super Admin-only endpoints continue to use isSuperAdmin() and are never granted here.
  if (auth.role === "staff") {
    if (!permission) return false;
    const rows = await env.DB.prepare(
      "SELECT permission_key FROM staff_access_grants WHERE staff_id=?"
    ).bind(Number(auth.sub)).all();
    const permissions = (rows.results || []).map(row => row.permission_key);
    return hasAdminPermission(permissions, permission);
  }

  if (auth.role !== "admin") return false;
  const row = await getAdminAccess(auth.sub);
  if (!row || Number(row.is_active) !== 1) return false;
  if (row.admin_type === "super_admin") return true;
  if (row.admin_type !== "additional_admin" || !permission) return false;
  // Additional Admin receives only the permissions explicitly granted by its parent Super Admin.
  // Super Admin-only account/role control remains protected by isSuperAdmin().
  let permissions = [];
  try { permissions = JSON.parse(row.permissions_json || "[]"); } catch (_) { permissions = []; }
  if (!Array.isArray(permissions)) permissions = [];
  // Payout staff may read the earnings ledger because it is required to select unpaid commissions.
  if (permission === "riders.earnings.view" &&
      url.pathname === "/api/admin/delivery-earnings" &&
      request.method === "GET") {
    return hasAdminPermission(permissions, permission) || permissions.includes("riders.payout");
  }
  return hasAdminPermission(permissions, permission);
};

const RIDER_WORKSPACE_PERMISSIONS = [
  "riders.manage",
  "riders.earnings.view",
  "riders.payout",
  "cod.view",
  "riders.audit.view"
];
const hasRiderWorkspaceAccess = async () => {
  for (const permission of RIDER_WORKSPACE_PERMISSIONS) {
    if (await isAdmin(permission)) return true;
  }
  return false;
};

      // AUTHENTICATION HELPERS

      const encoder = new TextEncoder();

      const toBase64Url = (bytes) => {
        let binary = "";
        for (const byte of bytes) {
          binary += String.fromCharCode(byte);
        }
        return btoa(binary)
          .replace(/\+/g, "-")
          .replace(/\//g, "_")
          .replace(/=+$/g, "");
      };

      const fromBase64Url = (value) => {
        const binary = atob(
          value.replace(/-/g, "+").replace(/_/g, "/")
        );
        return Uint8Array.from(binary, c => c.charCodeAt(0));
      };

      const getAuthKey = async () => {
        if (!env.AUTH_SECRET) {
          throw new Error("AUTH_SECRET is missing");
        }

        return crypto.subtle.importKey(
          "raw",
          encoder.encode(env.AUTH_SECRET),
          { name: "HMAC", hash: "SHA-256" },
          false,
          ["sign", "verify"]
        );
      };

      // Cloudflare Workers Web Crypto supports PBKDF2 up to 100,000 iterations.
      // Keep all newly generated hashes at the supported limit; do not auto-upgrade
      // to an iteration count that causes NotSupportedError in this runtime.
      const PASSWORD_ITERATIONS = 100000;
      const hashPassword = async (password, iterations = PASSWORD_ITERATIONS) => {
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const key = await crypto.subtle.importKey("raw",encoder.encode(password),"PBKDF2",false,["deriveBits"]);
        const bits = await crypto.subtle.deriveBits({name:"PBKDF2",salt,iterations,hash:"SHA-256"},key,256);
        return `pbkdf2$${iterations}$${toBase64Url(salt)}$${toBase64Url(new Uint8Array(bits))}`;
      };

      const verifyPassword = async (password, stored) => {
        try {
          const parts = String(stored||"").split("$");
          const iterations = Number(parts[1]);
          if (parts.length!==4 || parts[0]!=="pbkdf2" || iterations!==PASSWORD_ITERATIONS) return false;
          const salt=fromBase64Url(parts[2]), expected=fromBase64Url(parts[3]);
          if(salt.length!==16 || expected.length!==32) return false;
          const key=await crypto.subtle.importKey("raw",encoder.encode(password),"PBKDF2",false,["deriveBits"]);
          const bits=await crypto.subtle.deriveBits({name:"PBKDF2",salt,iterations,hash:"SHA-256"},key,256);
          const actual=new Uint8Array(bits);
          let difference=actual.length^expected.length;
          for(let i=0;i<Math.min(actual.length,expected.length);i++) difference|=actual[i]^expected[i];
          return difference===0;
        } catch { return false; }
      };

      // Durable login throttling: identifier and source IP are independently bounded.
      const makeLoginRateKey = async (label, value) => {
        const key = await getAuthKey();
        const digest = await crypto.subtle.sign(
          "HMAC",
          key,
          encoder.encode(`login-rate:${label}:${value}`)
        );
        return toBase64Url(new Uint8Array(digest));
      };

      const recordLoginAttempt = async (keyHash, limit) => {
        const row = await env.DB.prepare(`
          INSERT INTO auth_login_attempts
            (key_hash, window_started_at, attempts, blocked_until, updated_at)
          VALUES (?, datetime('now'), 1, NULL, datetime('now'))
          ON CONFLICT(key_hash) DO UPDATE SET
            attempts = CASE
              WHEN auth_login_attempts.window_started_at <= datetime('now','-15 minutes') THEN 1
              ELSE auth_login_attempts.attempts + 1
            END,
            window_started_at = CASE
              WHEN auth_login_attempts.window_started_at <= datetime('now','-15 minutes') THEN datetime('now')
              ELSE auth_login_attempts.window_started_at
            END,
            blocked_until = CASE
              WHEN auth_login_attempts.window_started_at <= datetime('now','-15 minutes') THEN NULL
              WHEN auth_login_attempts.attempts + 1 >= ? THEN datetime('now','+15 minutes')
              ELSE auth_login_attempts.blocked_until
            END,
            updated_at = datetime('now')
          RETURNING attempts, blocked_until
        `).bind(keyHash, limit).first();
        const blockedAt = row?.blocked_until
          ? Date.parse(String(row.blocked_until).replace(" ", "T") + "Z")
          : 0;
        return Number(row?.attempts || 0) >= limit ||
          (Number.isFinite(blockedAt) && blockedAt > Date.now());
      };

      // OTP request throttling: independent HMAC-keyed hourly buckets for phone and source IP.
      const recordOtpRequestAttempt = async (keyHash, limit) => {
        const row = await env.DB.prepare(`
          INSERT INTO otp_request_limits
            (key_hash, window_started_at, attempts, blocked_until, updated_at)
          VALUES (?, datetime('now'), 1, NULL, datetime('now'))
          ON CONFLICT(key_hash) DO UPDATE SET
            attempts = CASE
              WHEN otp_request_limits.window_started_at <= datetime('now','-1 hour') THEN 1
              ELSE otp_request_limits.attempts + 1
            END,
            window_started_at = CASE
              WHEN otp_request_limits.window_started_at <= datetime('now','-1 hour') THEN datetime('now')
              ELSE otp_request_limits.window_started_at
            END,
            blocked_until = CASE
              WHEN otp_request_limits.window_started_at <= datetime('now','-1 hour') THEN NULL
              WHEN otp_request_limits.attempts + 1 >= ? THEN datetime('now','+1 hour')
              ELSE otp_request_limits.blocked_until
            END,
            updated_at = datetime('now')
          RETURNING attempts, blocked_until
        `).bind(keyHash, limit).first();
        const blockedAt = row?.blocked_until
          ? Date.parse(String(row.blocked_until).replace(" ", "T") + "Z")
          : 0;
        return Number(row?.attempts || 0) >= limit ||
          (Number.isFinite(blockedAt) && blockedAt > Date.now());
      };

      const createAuthToken = async (user) => {
        const issuedAt = Math.floor(Date.now() / 1000);
        const expiresAt = issuedAt + 7 * 24 * 60 * 60;
        const jti = crypto.randomUUID();
        const payload = toBase64Url(
          encoder.encode(JSON.stringify({
            sub: user.id,
            role: user.role,
            jti,
            iat: issuedAt,
            exp: expiresAt
          }))
        );

        const key = await getAuthKey();
        const signature = await crypto.subtle.sign(
          "HMAC",
          key,
          encoder.encode(payload)
        );
        const token = `${payload}.${toBase64Url(new Uint8Array(signature))}`;

        // Persist every issued token so logout and account-wide revocation work server-side.
        await env.DB.prepare(`
          INSERT INTO auth_sessions(jti,user_id,role,expires_at)
          VALUES(?,?,?,datetime('now','+10 minutes'))
        `).bind(jti,user.id,user.role).run();
        return token;
      };

      const createStaffAuthToken = async (staff) => {
        const issuedAt=Math.floor(Date.now()/1000),expiresAt=issuedAt+7*24*60*60,jti=crypto.randomUUID();
        const payload=toBase64Url(encoder.encode(JSON.stringify({sub:staff.id,role:"staff",jti,iat:issuedAt,exp:expiresAt})));
        const key=await getAuthKey(),signature=await crypto.subtle.sign("HMAC",key,encoder.encode(payload));
        const token=payload+"."+toBase64Url(new Uint8Array(signature));
        await env.DB.prepare("INSERT INTO staff_auth_sessions(jti,staff_id,expires_at) VALUES(?,?,datetime('now','+10 minutes'))").bind(jti,staff.id).run();
        return token;
      };

      const readAuthToken = async () => {
        try {
          const authorization =
            request.headers.get("Authorization") || "";

          if (!authorization.startsWith("Bearer ")) {
            return null;
          }

          const token = authorization.slice(7);
          const parts = token.split(".");

          if (parts.length !== 2) return null;

          const key = await getAuthKey();

          const valid = await crypto.subtle.verify(
            "HMAC",
            key,
            fromBase64Url(parts[1]),
            encoder.encode(parts[0])
          );

          if (!valid) return null;

          const payload = JSON.parse(
            new TextDecoder().decode(fromBase64Url(parts[0]))
          );

          if (
            !Number.isInteger(payload.sub) ||
            !["buyer", "vendor", "admin", "delivery_man", "staff"].includes(payload.role) ||
            typeof payload.jti !== "string" || payload.jti.length < 20 ||
            payload.exp <= Math.floor(Date.now() / 1000)
          ) {
            return null;
          }

          if(payload.role==="staff"){
            const session=await env.DB.prepare("SELECT staff_id,revoked_at,expires_at FROM staff_auth_sessions WHERE jti=? LIMIT 1").bind(payload.jti).first();
            if(!session||Number(session.staff_id)!==payload.sub||session.revoked_at||Date.parse(String(session.expires_at).replace(" ","T")+"Z")<=Date.now())return null;
            const account=await env.DB.prepare("SELECT id,account_status FROM staff_accounts WHERE id=? LIMIT 1").bind(payload.sub).first();
            if(!account||account.account_status!=="active")return null;
            const touched=await env.DB.prepare("UPDATE staff_auth_sessions SET expires_at=datetime('now','+10 minutes') WHERE jti=? AND revoked_at IS NULL AND expires_at>datetime('now')").bind(payload.jti).run();
            if(Number(touched?.meta?.changes||0)!==1)return null;
            return payload;
          }
          const session = await env.DB.prepare(`
            SELECT user_id,role,revoked_at,expires_at
            FROM auth_sessions WHERE jti=? LIMIT 1
          `).bind(payload.jti).first();
          if (!session || Number(session.user_id)!==payload.sub ||
              session.role!==payload.role || session.revoked_at ||
              Date.parse(String(session.expires_at).replace(" ","T")+"Z") <= Date.now()) return null;
          const account = await env.DB.prepare(
            "SELECT role,account_status FROM users WHERE id = ? LIMIT 1"
          ).bind(payload.sub).first();
          if (!account || account.role !== payload.role || account.account_status !== "active") return null;
          const touched = await env.DB.prepare(`
            UPDATE auth_sessions
            SET expires_at=datetime('now','+10 minutes')
            WHERE jti=? AND revoked_at IS NULL AND expires_at>datetime('now')
          `).bind(payload.jti).run();
          if (Number(touched?.meta?.changes || 0) !== 1) return null;

          return payload;
        } catch {
          return null;
        }
      };

      // PASSWORD RECOVERY: non-enumerating email request + one-time reset token.
      if (url.pathname === "/api/auth/password/reset/request" && request.method === "POST") {
        const body=await readJson(request);
        const email=String(body.email||"").trim().toLowerCase();
        if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254)
          return json({success:false,message:"à¦¸à¦ à¦¿à¦• à¦‡à¦®à§‡à¦‡à¦² à¦ à¦¿à¦•à¦¾à¦¨à¦¾ à¦¦à¦¿à¦¨"},400);
        const ip=request.headers.get("CF-Connecting-IP")||"missing-ip";
        const emailKey=await makeLoginRateKey("password-reset-email",email);
        const ipKey=await makeLoginRateKey("password-reset-ip",ip);
        const emailCount=await env.DB.prepare("SELECT COUNT(*) AS total FROM password_reset_request_log WHERE email_key=? AND created_at>=datetime('now','-1 day')").bind(emailKey).first();
        const ipCount=await env.DB.prepare("SELECT COUNT(*) AS total FROM password_reset_request_log WHERE ip_key=? AND created_at>=datetime('now','-1 day')").bind(ipKey).first();
        if(Number(emailCount?.total||0)>=5||Number(ipCount?.total||0)>=20)
          return json({success:true,message:"à¦…à§à¦¯à¦¾à¦•à¦¾à¦‰à¦¨à§à¦Ÿ à¦¥à¦¾à¦•à¦²à§‡ à¦ªà¦¾à¦¸à¦“à¦¯à¦¼à¦¾à¦°à§à¦¡ à¦°à¦¿à¦¸à§‡à¦Ÿà§‡à¦° à¦¨à¦¿à¦°à§à¦¦à§‡à¦¶à¦¨à¦¾ à¦‡à¦®à§‡à¦‡à¦²à§‡ à¦ªà¦¾à¦ à¦¾à¦¨à§‹ à¦¹à¦¬à§‡"});
        await env.DB.prepare("INSERT INTO password_reset_request_log(email_key,ip_key) VALUES(?,?)").bind(emailKey,ipKey).run();
        const user=await env.DB.prepare("SELECT id,email FROM users WHERE lower(email)=? AND account_status='active' LIMIT 1").bind(email).first();
        if(user){
          const random=crypto.getRandomValues(new Uint8Array(32));
          const resetToken=toBase64Url(random);
          const authKey=await getAuthKey();
          const digest=await crypto.subtle.sign("HMAC",authKey,encoder.encode("password-reset:"+resetToken));
          const tokenHash=toBase64Url(new Uint8Array(digest));
          await env.DB.prepare("DELETE FROM password_reset_challenges WHERE user_id=? OR expires_at<=datetime('now')").bind(user.id).run();
          await env.DB.prepare("INSERT INTO password_reset_challenges(token_hash,user_id,expires_at) VALUES(?,?,datetime('now','+30 minutes'))").bind(tokenHash,user.id).run();
          if(env.APP_ENV==="staging"&&env.OTP_MODE==="test"){
            return json({success:true,message:"à¦…à§à¦¯à¦¾à¦•à¦¾à¦‰à¦¨à§à¦Ÿ à¦¥à¦¾à¦•à¦²à§‡ à¦ªà¦¾à¦¸à¦“à¦¯à¦¼à¦¾à¦°à§à¦¡ à¦°à¦¿à¦¸à§‡à¦Ÿà§‡à¦° à¦¨à¦¿à¦°à§à¦¦à§‡à¦¶à¦¨à¦¾ à¦‡à¦®à§‡à¦‡à¦²à§‡ à¦ªà¦¾à¦ à¦¾à¦¨à§‹ à¦¹à¦¬à§‡",test_reset_token:resetToken,expires_in_seconds:1800});
          }
          if(env.RESEND_API_KEY&&env.OTP_FROM_EMAIL){
            const base=String(env.PUBLIC_APP_URL||(env.APP_ENV==="staging"?"https://final-audit-upload.onlinebazar-staging.pages.dev":"https://onlinebazar.com")).replace(/\/$/,"");
            const resetUrl=base+"/reset-password?token="+encodeURIComponent(resetToken);
            const sent=await fetch("https://api.resend.com/emails",{method:"POST",headers:{"Authorization":"Bearer "+env.RESEND_API_KEY,"Content-Type":"application/json"},body:JSON.stringify({from:env.OTP_FROM_EMAIL,to:[email],subject:"Reset your OnlineBazar password",text:"Use this secure link to reset your OnlineBazar password. It expires in 30 minutes and can be used once: "+resetUrl+"\nIf you did not request this, ignore this email."})});
            if(!sent.ok) console.error("PASSWORD RESET EMAIL PROVIDER ERROR",sent.status);
          } else {
            console.error("PASSWORD RESET EMAIL PROVIDER NOT CONFIGURED");
          }
        }
        return json({success:true,message:"à¦…à§à¦¯à¦¾à¦•à¦¾à¦‰à¦¨à§à¦Ÿ à¦¥à¦¾à¦•à¦²à§‡ à¦ªà¦¾à¦¸à¦“à¦¯à¦¼à¦¾à¦°à§à¦¡ à¦°à¦¿à¦¸à§‡à¦Ÿà§‡à¦° à¦¨à¦¿à¦°à§à¦¦à§‡à¦¶à¦¨à¦¾ à¦‡à¦®à§‡à¦‡à¦²à§‡ à¦ªà¦¾à¦ à¦¾à¦¨à§‹ à¦¹à¦¬à§‡"});
      }

      if (url.pathname === "/api/auth/password/reset/confirm" && request.method === "POST") {
        const body=await readJson(request);
        const token=String(body.token||"").trim();
        const newPassword=String(body.new_password||"");
        if(token.length<32||token.length>128||newPassword.length<10||newPassword.length>128)
          return json({success:false,message:"à¦¬à§ˆà¦§ à¦°à¦¿à¦¸à§‡à¦Ÿ à¦Ÿà§‹à¦•à§‡à¦¨ à¦“ à¦•à¦®à¦ªà¦•à§à¦·à§‡ à§§à§¦ à¦…à¦•à§à¦·à¦°à§‡à¦° à¦ªà¦¾à¦¸à¦“à¦¯à¦¼à¦¾à¦°à§à¦¡ à¦¦à¦¿à¦¨"},400);
        const authKey=await getAuthKey();
        const digest=await crypto.subtle.sign("HMAC",authKey,encoder.encode("password-reset:"+token));
        const tokenHash=toBase64Url(new Uint8Array(digest));
        const challenge=await env.DB.prepare("SELECT user_id,expires_at,used_at FROM password_reset_challenges WHERE token_hash=? LIMIT 1").bind(tokenHash).first();
        if(!challenge||challenge.used_at||Date.parse(String(challenge.expires_at).replace(" ","T")+"Z")<=Date.now())
          return json({success:false,message:"à¦°à¦¿à¦¸à§‡à¦Ÿ à¦²à¦¿à¦‚à¦•à¦Ÿà¦¿ à¦…à¦¬à§ˆà¦§, à¦¬à§à¦¯à¦¬à¦¹à§ƒà¦¤ à¦…à¦¥à¦¬à¦¾ à¦®à§‡à§Ÿà¦¾à¦¦à§‹à¦¤à§à¦¤à§€à¦°à§à¦£"},410);
        const newHash=await hashPassword(newPassword);
        const result=await env.DB.batch([
          // Consume only if still unused; D1 serializes the batch so concurrent
          // requests cannot both change the password with the same reset token.
          env.DB.prepare("UPDATE users SET password_hash=? WHERE id=? AND EXISTS(SELECT 1 FROM password_reset_challenges WHERE token_hash=? AND used_at IS NULL AND expires_at>datetime('now'))").bind(newHash,challenge.user_id,tokenHash),
          env.DB.prepare("UPDATE password_reset_challenges SET used_at=datetime('now') WHERE token_hash=? AND used_at IS NULL AND expires_at>datetime('now')").bind(tokenHash),
          env.DB.prepare("UPDATE auth_sessions SET revoked_at=datetime('now') WHERE user_id=? AND revoked_at IS NULL").bind(challenge.user_id)
        ]);
        if(!result?.[0]?.meta?.changes || !result?.[1]?.meta?.changes) return json({success:false,message:"à¦°à¦¿à¦¸à§‡à¦Ÿ à¦²à¦¿à¦‚à¦•à¦Ÿà¦¿ à¦‡à¦¤à¦¿à¦®à¦§à§à¦¯à§‡ à¦¬à§à¦¯à¦¬à¦¹à§ƒà¦¤ à¦¹à¦¯à¦¼à§‡à¦›à§‡"},409);
        return json({success:true,message:"à¦ªà¦¾à¦¸à¦“à¦¯à¦¼à¦¾à¦°à§à¦¡ à¦¸à¦«à¦²à¦­à¦¾à¦¬à§‡ à¦ªà¦°à¦¿à¦¬à¦°à§à¦¤à¦¨ à¦¹à¦¯à¦¼à§‡à¦›à§‡à¥¤ à¦¨à¦¤à§à¦¨ à¦ªà¦¾à¦¸à¦“à¦¯à¦¼à¦¾à¦°à§à¦¡ à¦¦à¦¿à¦¯à¦¼à§‡ à¦²à¦—à¦‡à¦¨ à¦•à¦°à§à¦¨"});
      }

      // AUTHENTICATED PASSWORD CHANGE: verify current password, rotate credentials and sessions.
      if (url.pathname === "/api/auth/password/change" && request.method === "POST") {
        const auth=await readAuthToken();
        if(!auth) return json({success:false,message:"à¦¸à§‡à¦¶à¦¨ à¦¬à§ˆà¦§ à¦¨à¦¯à¦¼"},401);
        const body=await readJson(request);
        const current=String(body.current_password||"");
        const next=String(body.new_password||"");
        if(next.length<10||next.length>128) return json({success:false,message:"à¦¨à¦¤à§à¦¨ à¦ªà¦¾à¦¸à¦“à¦¯à¦¼à¦¾à¦°à§à¦¡ à¦•à¦®à¦ªà¦•à§à¦·à§‡ à§§à§¦ à¦…à¦•à§à¦·à¦°à§‡à¦° à¦¹à¦¤à§‡ à¦¹à¦¬à§‡"},400);
        const user=await env.DB.prepare("SELECT password_hash FROM users WHERE id=?").bind(auth.sub).first();
        if(!user||!(await verifyPassword(current,user.password_hash))) return json({success:false,message:"à¦¬à¦°à§à¦¤à¦®à¦¾à¦¨ à¦ªà¦¾à¦¸à¦“à¦¯à¦¼à¦¾à¦°à§à¦¡ à¦¸à¦ à¦¿à¦• à¦¨à¦¯à¦¼"},401);
        if(current===next) return json({success:false,message:"à¦¨à¦¤à§à¦¨ à¦ªà¦¾à¦¸à¦“à¦¯à¦¼à¦¾à¦°à§à¦¡à¦Ÿà¦¿ à¦¬à¦°à§à¦¤à¦®à¦¾à¦¨ à¦ªà¦¾à¦¸à¦“à¦¯à¦¼à¦¾à¦°à§à¦¡ à¦¥à§‡à¦•à§‡ à¦†à¦²à¦¾à¦¦à¦¾ à¦¹à¦¤à§‡ à¦¹à¦¬à§‡"},400);
        const nextHash=await hashPassword(next);
        await env.DB.batch([
          env.DB.prepare("UPDATE users SET password_hash=? WHERE id=?").bind(nextHash,auth.sub),
          env.DB.prepare("UPDATE auth_sessions SET revoked_at=datetime('now') WHERE user_id=? AND revoked_at IS NULL").bind(auth.sub)
        ]);
        return json({success:true,message:"à¦ªà¦¾à¦¸à¦“à¦¯à¦¼à¦¾à¦°à§à¦¡ à¦ªà¦°à¦¿à¦¬à¦°à§à¦¤à¦¨ à¦¹à¦¯à¦¼à§‡à¦›à§‡à¥¤ à¦¨à¦¿à¦°à¦¾à¦ªà¦¤à§à¦¤à¦¾à¦° à¦œà¦¨à§à¦¯ à¦†à¦¬à¦¾à¦° à¦²à¦—à¦‡à¦¨ à¦•à¦°à§à¦¨"});
      }

      // SERVER-SIDE SESSION REVOCATION: logout current token or all sessions for this account.
      if (url.pathname === "/api/auth/logout" && request.method === "POST") {
  const auth=await readAuthToken();if(!auth)return json({success:false,message:"সেশন ইতিমধ্যে শেষ হয়েছে"},401);
  if(auth.role==="staff"||auth.role==="admin"){const identity=await getWorkforceActor(auth);await recordWorkforceEvent({actor_type:identity.actor_type,actor_id:identity.actor_id,actor_label:identity.actor_label,subject_type:identity.actor_type,subject_id:identity.actor_id,subject_label:identity.actor_label,subject_role:identity.actor_role,action:"logout",metadata_json:JSON.stringify({source:"auth/logout"})});}
  if(auth.role==="staff")await env.DB.prepare("UPDATE staff_auth_sessions SET revoked_at=datetime('now') WHERE jti=? AND revoked_at IS NULL").bind(auth.jti).run();
  else await env.DB.prepare("UPDATE auth_sessions SET revoked_at=datetime('now') WHERE jti=? AND revoked_at IS NULL").bind(auth.jti).run();
  return json({success:true,message:"সফলভাবে লগআউট হয়েছে"});
}

if (url.pathname === "/api/auth/logout-all" && request.method === "POST") {
  const auth=await readAuthToken();if(!auth)return json({success:false,message:"সেশন বৈধ নয়"},401);
  if(auth.role==="staff"||auth.role==="admin"){const identity=await getWorkforceActor(auth);await recordWorkforceEvent({actor_type:identity.actor_type,actor_id:identity.actor_id,actor_label:identity.actor_label,subject_type:identity.actor_type,subject_id:identity.actor_id,subject_label:identity.actor_label,subject_role:identity.actor_role,action:"logout_all",metadata_json:JSON.stringify({source:"auth/logout-all"})});}
  if(auth.role==="staff")await env.DB.prepare("UPDATE staff_auth_sessions SET revoked_at=datetime('now') WHERE staff_id=? AND revoked_at IS NULL").bind(auth.sub).run();
  else await env.DB.prepare("UPDATE auth_sessions SET revoked_at=datetime('now') WHERE user_id=? AND revoked_at IS NULL").bind(auth.sub).run();
  return json({success:true,message:"এই অ্যাকাউন্টের সব সক্রিয় সেশন বাতিল করা হয়েছে"});
}

if(url.pathname==="/api/admin/access-requests"&&request.method==="POST"){
        const actor=await readAuthToken();if(!actor||actor.role!=="admin")return json({success:false,message:"Admin login required"},401);
        const profile=await getAdminAccess(actor.sub);if(!profile||profile.admin_type!=="additional_admin"||Number(profile.is_active)!==1)return json({success:false,message:"à¦¶à§à¦§à§ à¦¸à¦•à§à¦°à¦¿à§Ÿ Additional Admin à¦…à§à¦¯à¦¾à¦•à§à¦¸à§‡à¦¸ à¦šà¦¾à¦‡à¦¤à§‡ à¦ªà¦¾à¦°à¦¬à§‡à¦¨"},403);
        const body=await readJson(request),requested=Array.isArray(body.permissions)?[...new Set(body.permissions.map(String))]:[];
        if(!requested.length||requested.length>ADMIN_PAGE_ACCESS_REQUEST_KEYS.length||requested.some(key=>!ADMIN_PAGE_ACCESS_REQUEST_KEYS.includes(key)))return json({success:false,message:"à¦¶à§à¦§à§ à§¨à§¦à¦Ÿà¦¿ à¦…à¦¨à§à¦®à§‹à¦¦à¦¿à¦¤ à¦ªà§à¦°à¦¶à¦¾à¦¸à¦¨à¦¿à¦• à¦ªà§ƒà¦·à§à¦ à¦¾à¦° à¦®à¦§à§à¦¯ à¦¥à§‡à¦•à§‡ à¦¬à¦¿à¦­à¦¾à¦— à¦¨à¦¿à¦°à§à¦¬à¦¾à¦šà¦¨ à¦•à¦°à§à¦¨"},400);
        const pending=await env.DB.prepare("SELECT id FROM admin_access_requests WHERE requester_admin_id=? AND status='pending' LIMIT 1").bind(Number(actor.sub)).first();
        if(pending)return json({success:false,message:"à¦†à¦ªà¦¨à¦¾à¦° à¦à¦•à¦Ÿà¦¿ Access Request à¦‡à¦¤à¦¿à¦®à¦§à§à¦¯à§‡ à¦…à¦ªà§‡à¦•à§à¦·à¦®à¦¾à¦£ à¦†à¦›à§‡"},409);
        const row=await env.DB.prepare("INSERT INTO admin_access_requests(requester_admin_id,parent_super_admin_id,requested_permissions_json,status) VALUES(?,?,?,'pending') RETURNING id,requested_permissions_json,status,created_at").bind(Number(actor.sub),Number(profile.parent_super_admin_id),JSON.stringify(requested)).first();
        return json({success:true,message:"Access Request Super Admin-à¦à¦° à¦•à¦¾à¦›à§‡ à¦ªà¦¾à¦ à¦¾à¦¨à§‹ à¦¹à§Ÿà§‡à¦›à§‡",request:row},201);
      }
      if(url.pathname==="/api/admin/access-requests"&&request.method==="GET"){
  const actor=await readAuthToken();if(!actor||!(await isSuperAdmin()))return json({success:false,message:"শুধু Super Admin Access Request দেখতে পারবেন"},403);
  const filter=String(url.searchParams.get("status")||"pending");
  if(!["pending","approved","rejected","all"].includes(filter))return json({success:false,message:"Invalid request status filter"},400);
  const select="SELECT r.id,r.requester_admin_id,r.parent_super_admin_id,r.requested_permissions_json,r.status,r.created_at,r.reviewed_by,r.reviewed_at,u.name,u.email,aa.username,reviewer.name AS reviewed_by_name FROM admin_access_requests r JOIN users u ON u.id=r.requester_admin_id LEFT JOIN admin_accounts aa ON aa.user_id=u.id LEFT JOIN users reviewer ON reviewer.id=r.reviewed_by WHERE r.parent_super_admin_id=?";
  const rows=filter==="all"
    ?await env.DB.prepare(select+" ORDER BY r.created_at DESC,r.id DESC LIMIT 100").bind(Number(actor.sub)).all()
    :await env.DB.prepare(select+" AND r.status=? ORDER BY r.created_at DESC,r.id DESC LIMIT 100").bind(Number(actor.sub),filter).all();
  return json({success:true,requests:rows.results||[]});
}
const adminAccessRequestMatch=url.pathname.match(/^\/api\/admin\/access-requests\/(\d+)$/);
      if(adminAccessRequestMatch&&request.method==="PATCH"){
        const actor=await readAuthToken();if(!actor||!(await isSuperAdmin()))return json({success:false,message:"à¦¶à§à¦§à§ Super Admin Request à¦…à¦¨à§à¦®à§‹à¦¦à¦¨ à¦¬à¦¾ à¦ªà§à¦°à¦¤à§à¦¯à¦¾à¦–à§à¦¯à¦¾à¦¨ à¦•à¦°à¦¤à§‡ à¦ªà¦¾à¦°à¦¬à§‡à¦¨"},403);
        const id=Number(adminAccessRequestMatch[1]),body=await readJson(request),status=String(body.status||"");
        if(!["approved","rejected"].includes(status))return json({success:false,message:"approved à¦…à¦¥à¦¬à¦¾ rejected à¦¨à¦¿à¦°à§à¦¬à¦¾à¦šà¦¨ à¦•à¦°à§à¦¨"},400);
        const req=await env.DB.prepare("SELECT id,requester_admin_id,parent_super_admin_id,requested_permissions_json,status FROM admin_access_requests WHERE id=?").bind(id).first();
        if(!req||req.status!=="pending")return json({success:false,message:"Pending Access Request à¦ªà¦¾à¦“à§Ÿà¦¾ à¦¯à¦¾à§Ÿà¦¨à¦¿"},404);
        if(Number(req.parent_super_admin_id)!==Number(actor.sub))return json({success:false,message:"à¦à¦‡ Request à¦†à¦ªà¦¨à¦¾à¦° à¦…à¦§à§€à¦¨à§‡ à¦¨à§Ÿ"},403);
        let requested=[];try{requested=JSON.parse(req.requested_permissions_json||"[]")}catch(_){}
        const chosen=Array.isArray(body.grant_permissions)?[...new Set(body.grant_permissions.map(String))]:[];
        if(status==="approved"&&(!chosen.length||chosen.some(key=>!requested.includes(key)||!ADMIN_PAGE_ACCESS_REQUEST_KEYS.includes(key))))return json({success:false,message:"à¦¶à§à¦§à§ à¦…à¦¨à§à¦°à§‹à¦§ à¦•à¦°à¦¾ à§¨à§¦à¦Ÿà¦¿ à¦ªà§ƒà¦·à§à¦ à¦¾à¦° à¦®à¦§à§à¦¯ à¦¥à§‡à¦•à§‡ à¦…à¦¨à§à¦¤à¦¤ à¦à¦•à¦Ÿà¦¿ à¦…à¦¨à§à¦®à§‹à¦¦à¦¨ à¦•à¦°à§à¦¨"},400);
        const auditBefore={request_id:id,status:"pending",requested_permissions:requested};
const auditAfter={request_id:id,status,granted_permissions:chosen,reviewed_by:Number(actor.sub)};
const auditAction=status==="approved"?"additional_admin_access_request_approved":"additional_admin_access_request_rejected";
const statements=[
  env.DB.prepare("UPDATE admin_access_requests SET status=?,reviewed_by=?,reviewed_at=CURRENT_TIMESTAMP WHERE id=? AND status='pending'").bind(status,Number(actor.sub),id),
  env.DB.prepare("INSERT INTO admin_audit_log(performed_by,target_user_id,action,before_json,after_json) VALUES(?,?,?,?,?)").bind(Number(actor.sub),Number(req.requester_admin_id),auditAction,JSON.stringify(auditBefore),JSON.stringify(auditAfter))
];
        if(status==="approved"){
          const target=await env.DB.prepare("SELECT permissions_json FROM admin_access WHERE user_id=? AND admin_type='additional_admin'").bind(Number(req.requester_admin_id)).first();
          if(!target)return json({success:false,message:"Additional Admin à¦…à§à¦¯à¦¾à¦•à¦¾à¦‰à¦¨à§à¦Ÿ à¦ªà¦¾à¦“à§Ÿà¦¾ à¦¯à¦¾à§Ÿà¦¨à¦¿"},404);
          let existing=[];try{existing=JSON.parse(target.permissions_json||"[]")}catch(_){};if(!Array.isArray(existing))existing=[];
          const merged=[...new Set([...existing,...chosen])];
          statements.push(env.DB.prepare("UPDATE admin_access SET permissions_json=?,updated_at=CURRENT_TIMESTAMP WHERE user_id=?").bind(JSON.stringify(merged),Number(req.requester_admin_id)));
        }
        await env.DB.batch(statements);
        return json({success:true,message:status==="approved"?"à¦¨à¦¿à¦°à§à¦¬à¦¾à¦šà¦¿à¦¤ à¦…à§à¦¯à¦¾à¦•à§à¦¸à§‡à¦¸ à¦…à¦¨à§à¦®à§‹à¦¦à¦¿à¦¤ à¦¹à§Ÿà§‡à¦›à§‡":"Access Request à¦ªà§à¦°à¦¤à§à¦¯à¦¾à¦–à§à¦¯à¦¾à¦¨ à¦•à¦°à¦¾ à¦¹à§Ÿà§‡à¦›à§‡",granted:chosen});
      }

      // SUPER ADMIN ONLY: manage additional administrators and granular permissions.
      if (url.pathname === "/api/admin/admin-users" && request.method === "GET") {
        const auth = await readAuthToken();
        if (!auth || !(await isSuperAdmin())) return json({success:false,message:"à¦¶à§à¦§à§ Super Admin à¦à¦‡ à¦•à¦¾à¦œ à¦•à¦°à¦¤à§‡ à¦ªà¦¾à¦°à¦¬à§‡à¦¨"},403);
        const rows = await env.DB.prepare(`
          SELECT u.id,u.name,u.email,u.phone,aa.username,a.admin_type,a.permissions_json,a.is_active,
                 a.parent_super_admin_id,a.created_at
          FROM admin_access a JOIN users u ON u.id=a.user_id
          LEFT JOIN admin_accounts aa ON aa.user_id=u.id
          WHERE a.admin_type='additional_admin' AND a.parent_super_admin_id=?
          ORDER BY u.id
        `).bind(auth.sub).all();
        return json({success:true,admins:(rows.results||[]).map(x=>{let permissions=[];try{permissions=JSON.parse(x.permissions_json||"[]")}catch(_){}return {...x,permissions:Array.isArray(permissions)?permissions:[]};})});
      }

      if (url.pathname === "/api/admin/admin-users" && request.method === "POST") {
        const auth = await readAuthToken();
        if (!auth || !(await isSuperAdmin())) return json({success:false,message:"à¦¶à§à¦§à§ Super Admin Additional Admin à¦¤à§ˆà¦°à¦¿ à¦•à¦°à¦¤à§‡ à¦ªà¦¾à¦°à¦¬à§‡à¦¨"},403);
        const body = await readJson(request);
        const name = String(body.name||"").trim();
        const username = String(body.username||"").trim().toLowerCase();
        const email = String(body.email||"").trim().toLowerCase();
        const phone = String(body.phone||"").trim()||null;
        const password = String(body.password||"");
        const permissions = [];
        if(name.length<2||name.length>100||!/^[a-z0-9._-]{3,32}$/.test(username)||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||password.length<12||password.length>128){
          return json({success:false,message:"à¦¨à¦¾à¦®, à§©â€“à§©à§¨ à¦…à¦•à§à¦·à¦°à§‡à¦° à¦¬à§ˆà¦§ Username, à¦¸à¦ à¦¿à¦• à¦‡à¦®à§‡à¦‡à¦² à¦à¦¬à¦‚ à¦•à¦®à¦ªà¦•à§à¦·à§‡ à§§à§¨ à¦…à¦•à§à¦·à¦°à§‡à¦° à¦ªà¦¾à¦¸à¦“à¦¯à¦¼à¦¾à¦°à§à¦¡ à¦¦à¦¿à¦¨"},400);
        }
        const existing = await env.DB.prepare("SELECT id FROM users WHERE lower(email)=? OR phone=?").bind(email,phone||"").first();
        const existingUsername = await env.DB.prepare("SELECT user_id FROM admin_accounts WHERE lower(username)=?").bind(username).first();
        if(existing||existingUsername) return json({success:false,message:existingUsername?"à¦à¦‡ Username à¦†à¦—à§‡ à¦¥à§‡à¦•à§‡à¦‡ à¦¬à§à¦¯à¦¬à¦¹à§ƒà¦¤ à¦¹à¦šà§à¦›à§‡":"à¦à¦‡ à¦‡à¦®à§‡à¦‡à¦²/à¦«à§‹à¦¨à§‡ à¦…à§à¦¯à¦¾à¦•à¦¾à¦‰à¦¨à§à¦Ÿ à¦†à¦—à§‡ à¦¥à§‡à¦•à§‡à¦‡ à¦†à¦›à§‡"},409);
        const passwordHash = await hashPassword(password);
        const user = await env.DB.prepare(`
          INSERT INTO users(name,email,phone,password_hash,role) VALUES(?,?,?,?,'admin') RETURNING id,name,email,phone,role
        `).bind(name,email,phone,passwordHash).first();
        await env.DB.batch([
          env.DB.prepare(`
            INSERT INTO admin_accounts(user_id,username,access_level,status,must_change_password,created_by)
            VALUES(?,?,'admin','active',0,?)
          `).bind(user.id,username,auth.sub),
          env.DB.prepare(`
            INSERT INTO admin_access(user_id,admin_type,parent_super_admin_id,permissions_json,is_active)
            VALUES(?,'additional_admin',?,?,1)
          `).bind(user.id,auth.sub,JSON.stringify(permissions)),
          env.DB.prepare(`
            INSERT INTO admin_audit_log(performed_by,target_user_id,action,before_json,after_json)
            VALUES(?,?,'additional_admin_created',NULL,?)
          `).bind(auth.sub,user.id,JSON.stringify({username,permissions,is_active:true}))
        ]);
        return json({success:true,message:"Additional Admin à¦¤à§ˆà¦°à¦¿ à¦¹à¦¯à¦¼à§‡à¦›à§‡",admin:{...user,username,admin_type:"additional_admin",permissions}},201);
      }

      if(url.pathname==="/api/admin/admin-audit-log"&&request.method==="GET"){
        if(!(await isSuperAdmin())) return json({success:false,message:"à¦¶à§à¦§à§ Super Admin Audit Log à¦¦à§‡à¦–à¦¤à§‡ à¦ªà¦¾à¦°à¦¬à§‡à¦¨"},403);
        const rows=await env.DB.prepare(`
          SELECT * FROM (
            SELECT l.id,l.performed_by,l.target_user_id,l.action,l.before_json,l.after_json,l.created_at,
                   p.name AS performed_by_name,t.name AS target_name,
                   'current' AS log_source
            FROM admin_audit_log l
            JOIN users p ON p.id=l.performed_by
            LEFT JOIN users t ON t.id=l.target_user_id
            UNION ALL
            SELECT l.id,l.actor_admin_id AS performed_by,l.target_admin_id AS target_user_id,
                   l.action,NULL AS before_json,l.details_json AS after_json,l.created_at,
                   p.name AS performed_by_name,t.name AS target_name,
                   'legacy' AS log_source
            FROM admin_audit_logs l
            JOIN users p ON p.id=l.actor_admin_id
            LEFT JOIN users t ON t.id=l.target_admin_id
          )
          ORDER BY created_at DESC,id DESC
          LIMIT 200
        `).all();
        return json({success:true,audit_log:rows.results||[]});
      }

      if(url.pathname==="/api/admin/profile"&&request.method==="PATCH"){
  const actor=await readAuthToken();if(!actor||actor.role!=="admin")return json({success:false,message:"Admin session required"},401);const access=await getAdminAccess(actor.sub);if(!access||Number(access.is_active)!==1||!isKnownAdminType(access.admin_type))return json({success:false,message:"Active Admin access required"},403);
  const current=await env.DB.prepare("SELECT id,name,email,role FROM users WHERE id=? AND role='admin'").bind(Number(actor.sub)).first();
  if(!current)return json({success:false,message:"Admin profile not found"},404);
  const body=await readJson(request),name=String(body.name??current.name??"").trim(),email=String(body.email??current.email??"").trim().toLowerCase();
  if(name.length<2||name.length>100||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return json({success:false,message:"Valid name and email are required"},400);
  const duplicate=await env.DB.prepare("SELECT id FROM users WHERE lower(email)=lower(?) AND id<>? LIMIT 1").bind(email,Number(actor.sub)).first();
  if(duplicate)return json({success:false,message:"Email is already in use"},409);
  const before={name:current.name,email:current.email},after={name,email},label=await getAdminHistoryLabel(actor.sub);
  await env.DB.batch([
    env.DB.prepare("UPDATE users SET name=?,email=? WHERE id=?").bind(name,email,Number(actor.sub)),
    env.DB.prepare("INSERT INTO workforce_audit_events(actor_type,actor_id,actor_label,subject_type,subject_id,subject_label,subject_role,action,before_json,after_json,metadata_json) VALUES(?,?,?,?,?,?,?,?,?,?,?)").bind("admin",Number(actor.sub),label,"admin",Number(actor.sub),label,access.admin_type,"profile_updated",JSON.stringify(before),JSON.stringify(after),JSON.stringify({source:"api/admin/profile"}))
  ]);
  return json({success:true,message:"Admin profile updated",profile:after});
}

const adminUserProfileMatch=url.pathname.match(/^\/api\/admin\/admin-users\/(\d+)\/profile$/);
if(adminUserProfileMatch&&request.method==="PATCH"){
  const actor=await readAuthToken();if(!actor||actor.role!=="admin"||!(await isSuperAdmin()))return json({success:false,message:"Only Super Admin can update an Additional Admin profile"},403);
  const targetId=Number(adminUserProfileMatch[1]);
  const target=await env.DB.prepare("SELECT a.user_id,a.admin_type,a.parent_super_admin_id,u.name,u.email FROM admin_access a JOIN users u ON u.id=a.user_id WHERE a.user_id=? AND a.admin_type='additional_admin'").bind(targetId).first();
  if(!target)return json({success:false,message:"Additional Admin not found"},404);
  if(Number(target.parent_super_admin_id)!==Number(actor.sub))return json({success:false,message:"Additional Admin is outside your administration"},403);
  const body=await readJson(request),name=String(body.name??target.name??"").trim(),email=String(body.email??target.email??"").trim().toLowerCase();
  if(name.length<2||name.length>100||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return json({success:false,message:"Valid name and email are required"},400);
  const duplicate=await env.DB.prepare("SELECT id FROM users WHERE lower(email)=lower(?) AND id<>? LIMIT 1").bind(email,targetId).first();
  if(duplicate)return json({success:false,message:"Email is already in use"},409);
  const before={name:target.name,email:target.email},after={name,email},actorLabel=await getAdminHistoryLabel(actor.sub),subjectLabel=await getAdminHistoryLabel(targetId);
  await env.DB.batch([
    env.DB.prepare("UPDATE users SET name=?,email=? WHERE id=?").bind(name,email,targetId),
    env.DB.prepare("INSERT INTO workforce_audit_events(actor_type,actor_id,actor_label,subject_type,subject_id,subject_label,subject_role,action,before_json,after_json,metadata_json) VALUES(?,?,?,?,?,?,?,?,?,?,?)").bind("admin",Number(actor.sub),actorLabel,"admin",targetId,subjectLabel,"additional_admin","profile_updated",JSON.stringify(before),JSON.stringify(after),JSON.stringify({source:"api/admin/admin-users/:id/profile"}))
  ]);
  return json({success:true,message:"Additional Admin profile updated",profile:after});
}

const adminUserMatch = url.pathname.match(/^\/api\/admin\/admin-users\/(\d+)$/);
      if(adminUserMatch && request.method==="PATCH"){
        const actor=await readAuthToken();
        if(!actor || actor.role!=="admin" || !(await isSuperAdmin())) return json({success:false,message:"à¦¶à§à¦§à§ Super Admin Permission à¦ªà¦°à¦¿à¦¬à¦°à§à¦¤à¦¨ à¦•à¦°à¦¤à§‡ à¦ªà¦¾à¦°à¦¬à§‡à¦¨"},403);
        const targetId=Number(adminUserMatch[1]);
        const body=await readJson(request);
        if(body.is_active!==undefined && typeof body.is_active!=="boolean") return json({success:false,message:"is_active boolean à¦¹à¦¤à§‡ à¦¹à¦¬à§‡"},400);
        const hasPermissions=Object.prototype.hasOwnProperty.call(body,"permissions");
        if(hasPermissions && !Array.isArray(body.permissions)) return json({success:false,message:"permissions à¦…à¦¬à¦¶à§à¦¯à¦‡ à¦à¦•à¦Ÿà¦¿ à¦¤à¦¾à¦²à¦¿à¦•à¦¾ à¦¹à¦¤à§‡ à¦¹à¦¬à§‡"},400);
        const permissions=hasPermissions?[...new Set(body.permissions)]:null;
        if(permissions && permissions.some(p=>!ADMIN_PERMISSION_KEYS.includes(p))) return json({success:false,message:"à¦…à¦¬à§ˆà¦§ Permission"},400);
        const target=await env.DB.prepare("SELECT user_id,admin_type,parent_super_admin_id,permissions_json,is_active FROM admin_access WHERE user_id=?").bind(targetId).first();
        if(!target || target.admin_type!=="additional_admin") return json({success:false,message:"Additional Admin à¦ªà¦¾à¦“à¦¯à¦¼à¦¾ à¦¯à¦¾à¦¯à¦¼à¦¨à¦¿"},404);
        if(Number(target.parent_super_admin_id)!==Number(actor.sub)) return json({success:false,message:"à¦à¦‡ Additional Admin à¦†à¦ªà¦¨à¦¾à¦° à¦ªà§à¦°à¦¶à¦¾à¦¸à¦¨à¦¿à¦• à¦…à¦§à§€à¦¨à§‡ à¦¨à§‡à¦‡"},403);
        const beforePermissions=(()=>{try{return JSON.parse(target.permissions_json||"[]")}catch(_){return []}})();
        const statements=[];
        if(hasPermissions) statements.push(env.DB.prepare("UPDATE admin_access SET permissions_json=?,updated_at=CURRENT_TIMESTAMP WHERE user_id=?").bind(JSON.stringify(permissions),targetId));
        if(body.is_active!==undefined) statements.push(env.DB.prepare("UPDATE admin_access SET is_active=?,updated_at=CURRENT_TIMESTAMP WHERE user_id=?").bind(body.is_active?1:0,targetId));
        if(!statements.length) return json({success:false,message:"à¦ªà¦°à¦¿à¦¬à¦°à§à¦¤à¦¨à§‡à¦° à¦¤à¦¥à§à¦¯ à¦¦à¦¿à¦¨"},400);
        const after={permissions:hasPermissions?permissions:beforePermissions,is_active:body.is_active===undefined?Boolean(target.is_active):body.is_active};
        const action=body.is_active===false?"admin_deactivated":body.is_active===true?"admin_activated":"permissions_updated";
        statements.push(env.DB.prepare("INSERT INTO admin_audit_log(performed_by,target_user_id,action,before_json,after_json) VALUES(?,?,?,?,?)").bind(actor.sub,targetId,action,JSON.stringify({permissions:beforePermissions,is_active:Boolean(target.is_active)}),JSON.stringify(after)));
        await env.DB.batch(statements);
        const saved=await env.DB.prepare("SELECT permissions_json,is_active FROM admin_access WHERE user_id=? LIMIT 1").bind(targetId).first();
        if(!saved) return json({success:false,message:"à¦†à¦ªà¦¡à§‡à¦Ÿà§‡à¦° à¦ªà¦° Admin à¦°à§‡à¦•à¦°à§à¦¡ à¦ªà¦¾à¦“à¦¯à¦¼à¦¾ à¦¯à¦¾à¦¯à¦¼à¦¨à¦¿"},500);
        let savedPermissions=[];try{savedPermissions=JSON.parse(saved.permissions_json||"[]")}catch(_){}
        if(hasPermissions && JSON.stringify(savedPermissions)!==JSON.stringify(permissions)) return json({success:false,message:"Permission à¦¸à¦‚à¦°à¦•à§à¦·à¦£ à¦¯à¦¾à¦šà¦¾à¦‡ à¦•à¦°à¦¾ à¦¯à¦¾à¦¯à¦¼à¦¨à¦¿"},500);
        return json({success:true,message:"Additional Admin Permission à¦†à¦ªà¦¡à§‡à¦Ÿ à¦¹à¦¯à¦¼à§‡à¦›à§‡",admin:{user_id:targetId,permissions:savedPermissions,is_active:Boolean(saved.is_active)}});
      }

      // GATEWAY INTERFACE PLACEHOLDERS â€” intentionally disabled until a provider adapter,
      // merchant credentials, callback signature verifier and sandbox certification exist.
      // Never mark orders/payments paid from a client request.
      if (url.pathname === "/api/payments/initiate" && request.method === "POST") {
        const auth = await readAuthToken();
        if (!auth || auth.role !== "buyer") {
          return json({ success:false, message:"Buyer login required" },401);
        }
        const body = await readJson(request);
        const provider = String(body.provider || "").trim().toLowerCase();
        if (!["bkash","nagad","rocket","bank"].includes(provider)) {
          return json({ success:false, message:"Unsupported payment provider" },400);
        }
        return json({
          success:false,
          code:"PAYMENT_PROVIDER_NOT_CONFIGURED",
          message:"à¦à¦‡ à¦ªà§‡à¦®à§‡à¦¨à§à¦Ÿ à¦ªà¦¦à§à¦§à¦¤à¦¿ à¦à¦–à¦¨à§‹ à¦šà¦¾à¦²à§ à¦¹à§Ÿà¦¨à¦¿à¥¤ COD à¦¬à§à¦¯à¦¬à¦¹à¦¾à¦° à¦•à¦°à§à¦¨à¥¤"
        },503);
      }

      const paymentWebhookMatch = url.pathname.match(/^\/api\/payments\/webhooks\/(bkash|nagad|rocket|bank)$/);
      if (paymentWebhookMatch && request.method === "POST") {
        // No provider callback is trusted until a provider-specific signature verifier
        // is implemented and its secret is provisioned as an encrypted Worker secret.
        return json({
          success:false,
          code:"PAYMENT_WEBHOOK_NOT_CONFIGURED",
          message:"Payment provider callback is not enabled"
        },503);
      }

      // SUPER ADMIN HISTORY CENTER: read-only, append-only audit streams.
      // ADMIN: PROFILE-ONLY BIODATA HISTORY. No order, payment, product or operational audit data.
      const profileHistoryMatch=url.pathname.match(/^\/api\/admin\/profile-history\/(delivery|vendors|buyers)$/);
      if(profileHistoryMatch && request.method==="GET"){
        const kind=profileHistoryMatch[1];
        const role=kind==="delivery"?"delivery_man":kind==="vendors"?"vendor":"buyer";
        const permission=kind==="delivery"?"history.delivery.view":kind==="vendors"?"history.vendor.view":"history.buyer.view";
        if(!(await isAdmin(permission))) return json({success:false,message:"Profile history permission required"},403);
        const limit=Math.min(250,Math.max(1,Number(url.searchParams.get("limit")||100)));
        const rows=await env.DB.prepare(`
          SELECT h.id,h.user_id,h.profile_role,h.event_type,h.before_json,h.after_json,h.actor_user_id,h.occurred_at,
                 u.name,u.email,u.phone
          FROM account_profile_history h
          JOIN users u ON u.id=h.user_id
          WHERE h.profile_role=?
          ORDER BY h.occurred_at DESC,h.id DESC LIMIT ?
        `).bind(role,limit).all();
        return json({success:true,history:rows.results||[]});
      }

      if (request.method === "GET" && url.pathname === "/api/admin/history/delivery") {
        if (!(await isAdmin("history.delivery.view"))) return json({success:false,message:"History permission required"},403);
        const limit=Math.min(250,Math.max(1,Number(url.searchParams.get("limit")||100)));
        const rows=await env.DB.prepare(`
          SELECT e.id,e.order_id,e.delivery_man_id,e.actor_user_id,e.actor_role,e.event_type,
                 e.previous_value,e.new_value,e.reason,e.details_json,e.occurred_at,
                 rider.name AS rider_name,actor.name AS actor_name
          FROM delivery_audit_events e
          LEFT JOIN users rider ON rider.id=e.delivery_man_id
          LEFT JOIN users actor ON actor.id=e.actor_user_id
          ORDER BY e.occurred_at DESC,e.id DESC LIMIT ?
        `).bind(limit).all();
        const accountRows=await env.DB.prepare(`
          SELECT e.id,NULL AS order_id,e.target_user_id AS delivery_man_id,e.actor_user_id,
                 'admin' AS actor_role,e.action AS event_type,e.before_json AS previous_value,
                 e.after_json AS new_value,e.reason,NULL AS details_json,e.occurred_at,
                 rider.name AS rider_name,actor.name AS actor_name
          FROM admin_account_audit_events e
          LEFT JOIN users rider ON rider.id=e.target_user_id
          LEFT JOIN users actor ON actor.id=e.actor_user_id
          WHERE e.target_role='delivery_man'
          ORDER BY e.occurred_at DESC,e.id DESC LIMIT ?
        `).bind(limit).all();
        const history=[...(rows.results||[]),...(accountRows.results||[])]
          .sort((a,b)=>String(b.occurred_at).localeCompare(String(a.occurred_at))||Number(b.id)-Number(a.id))
          .slice(0,limit);
        return json({success:true,history});
      }
      if (request.method === "GET" && url.pathname === "/api/admin/history/vendors") {
        if (!(await isAdmin("history.vendor.view"))) return json({success:false,message:"History permission required"},403);
        const limit=Math.min(250,Math.max(1,Number(url.searchParams.get("limit")||100)));
        const rows=await env.DB.prepare(`
          SELECT e.id,e.vendor_user_id,e.actor_user_id,e.actor_role,e.event_type,e.reference_type,
                 e.reference_id,e.previous_value,e.new_value,e.reason,e.details_json,e.occurred_at,
                 vendor.name AS vendor_name,actor.name AS actor_name
          FROM vendor_audit_events e
          LEFT JOIN users vendor ON vendor.id=e.vendor_user_id
          LEFT JOIN users actor ON actor.id=e.actor_user_id
          ORDER BY e.occurred_at DESC,e.id DESC LIMIT ?
        `).bind(limit).all();
        const accountRows=await env.DB.prepare(`
          SELECT e.id,e.target_user_id AS vendor_user_id,e.actor_user_id,'admin' AS actor_role,
                 e.action AS event_type,'user' AS reference_type,e.target_user_id AS reference_id,
                 e.before_json AS previous_value,e.after_json AS new_value,e.reason,
                 NULL AS details_json,e.occurred_at,vendor.name AS vendor_name,actor.name AS actor_name
          FROM admin_account_audit_events e
          LEFT JOIN users vendor ON vendor.id=e.target_user_id
          LEFT JOIN users actor ON actor.id=e.actor_user_id
          WHERE e.target_role='vendor' AND e.action IN ('account_updated','account_archived')
          ORDER BY e.occurred_at DESC,e.id DESC LIMIT ?
        `).bind(limit).all();
        const history=[...(rows.results||[]),...(accountRows.results||[])]
          .sort((a,b)=>String(b.occurred_at).localeCompare(String(a.occurred_at))||Number(b.id)-Number(a.id))
          .slice(0,limit);
        return json({success:true,history});
      }
      if (request.method === "GET" && url.pathname === "/api/admin/history/buyers") {
        if (!(await isAdmin("history.buyer.view"))) return json({success:false,message:"History permission required"},403);
        const limit=Math.min(250,Math.max(1,Number(url.searchParams.get("limit")||100)));
        const rows=await env.DB.prepare(`
          SELECT e.id,e.buyer_user_id,e.actor_user_id,e.actor_role,e.event_type,e.reference_type,
                 e.reference_id,e.previous_value,e.new_value,e.reason,e.details_json,e.occurred_at,
                 buyer.name AS buyer_name,actor.name AS actor_name
          FROM buyer_audit_events e
          LEFT JOIN users buyer ON buyer.id=e.buyer_user_id
          LEFT JOIN users actor ON actor.id=e.actor_user_id
          ORDER BY e.occurred_at DESC,e.id DESC LIMIT ?
        `).bind(limit).all();
        const accountRows=await env.DB.prepare(`
          SELECT e.id,e.target_user_id AS buyer_user_id,e.actor_user_id,'admin' AS actor_role,
                 e.action AS event_type,'user' AS reference_type,e.target_user_id AS reference_id,
                 e.before_json AS previous_value,e.after_json AS new_value,e.reason,
                 NULL AS details_json,e.occurred_at,buyer.name AS buyer_name,actor.name AS actor_name
          FROM admin_account_audit_events e
          LEFT JOIN users buyer ON buyer.id=e.target_user_id
          LEFT JOIN users actor ON actor.id=e.actor_user_id
          WHERE e.target_role='buyer' AND e.action='account_archived'
          ORDER BY e.occurred_at DESC,e.id DESC LIMIT ?
        `).bind(limit).all();
        const history=[...(rows.results||[]),...(accountRows.results||[])]
          .sort((a,b)=>String(b.occurred_at).localeCompare(String(a.occurred_at))||Number(b.id)-Number(a.id))
          .slice(0,limit);
        return json({success:true,history});
      }

      // ADMIN: READ-ONLY PAYMENT LEDGER VIEWS (Migration 0004).
      // These endpoints expose audit data only; they never initiate, settle or refund money.
      if (url.pathname === "/api/admin/payment-transactions" && request.method === "GET") {
        if (!(await isAdmin())) return json({success:false,message:"Admin access required"},403);
        const rows = await env.DB.prepare(`
          SELECT id,order_id,payment_id,provider,merchant_reference,provider_transaction_id,
                 amount,currency,transaction_status,failure_code,failure_message,
                 initiated_at,paid_at,expired_at,created_at,updated_at
          FROM payment_transactions ORDER BY id DESC LIMIT 100
        `).all();
        return json({success:true,payment_transactions:rows.results||[]});
      }
      if (url.pathname === "/api/admin/payment-refunds" && request.method === "GET") {
        if (!(await isAdmin())) return json({success:false,message:"Admin access required"},403);
        const rows = await env.DB.prepare(`
          SELECT r.id,r.payment_transaction_id,r.merchant_refund_reference,r.provider_refund_id,
                 r.amount,r.refund_status,r.reason,r.requested_by,r.requested_at,r.completed_at,
                 t.order_id,t.provider,t.currency
          FROM payment_refunds r
          JOIN payment_transactions t ON t.id=r.payment_transaction_id
          ORDER BY r.id DESC LIMIT 100
        `).all();
        return json({success:true,payment_refunds:rows.results||[]});
      }
      if (url.pathname === "/api/admin/payment-reconciliation" && request.method === "GET") {
        if (!(await isAdmin())) return json({success:false,message:"Admin access required"},403);
        const rows = await env.DB.prepare(`
          SELECT id,provider,payment_transaction_id,reference,reconciliation_status,
                 expected_amount,received_amount,notes,reviewed_by,created_at
          FROM payment_reconciliation_log ORDER BY id DESC LIMIT 100
        `).all();
        return json({success:true,reconciliation_log:rows.results||[]});
      }

      // BANK & TRANSACTION MANAGEMENT â€” manual bank records only; no bank gateway integration.
      const bankPath = url.pathname;
      const bankAuth = async (permission) => {
        if (!(await isAdmin(permission))) return null;
        return await readAuthToken();
      };
      const bankPaisa = value => {
        const n = Number(value);
        if (!Number.isFinite(n) || n <= 0 || n > 99999999999) return null;
        return Math.round(n * 100);
      };
      const bankAudit = async (entityType, entityId, action, beforeValue, afterValue, reason, actorId) => {
        await env.DB.prepare(`INSERT INTO bank_audit_events
          (entity_type,entity_id,action,before_json,after_json,reason,actor_user_id)
          VALUES(?,?,?,?,?,?,?)`).bind(entityType,entityId,action,
          beforeValue == null ? null : JSON.stringify(beforeValue),
          afterValue == null ? null : JSON.stringify(afterValue),reason || null,Number(actorId)).run();
      };

      if (bankPath === "/api/admin/bank/summary" && request.method === "GET") {
        if (!(await bankAuth("payments.view"))) return json({success:false,message:"Bank viewing permission required"},403);
        const [accounts, tx, pending, incoming, outgoing, unmatched] = await Promise.all([
          env.DB.prepare("SELECT COUNT(*) AS total, SUM(CASE WHEN status='active' THEN 1 ELSE 0 END) AS active FROM bank_accounts").first(),
          env.DB.prepare("SELECT COUNT(*) AS total FROM bank_transactions").first(),
          env.DB.prepare("SELECT COUNT(*) AS total FROM bank_transactions WHERE status='pending'").first(),
          env.DB.prepare("SELECT COALESCE(SUM(amount_paisa),0) AS total FROM bank_transactions WHERE direction='incoming' AND status='verified'").first(),
          env.DB.prepare("SELECT COALESCE(SUM(amount_paisa),0) AS total FROM bank_transactions WHERE direction='outgoing' AND status='verified'").first(),
          env.DB.prepare("SELECT COUNT(*) AS total FROM bank_reconciliation_rows WHERE reconciliation_status IN ('unmatched','mismatch','duplicate')").first()
        ]);
        return json({success:true,summary:{accounts:accounts?.total||0,active_accounts:accounts?.active||0,transactions:tx?.total||0,pending:pending?.total||0,verified_incoming_paisa:incoming?.total||0,verified_outgoing_paisa:outgoing?.total||0,unmatched_statement_rows:unmatched?.total||0}});
      }

      if (bankPath === "/api/admin/bank/accounts" && request.method === "GET") {
        if (!(await bankAuth("payments.view"))) return json({success:false,message:"Bank viewing permission required"},403);
        const rows=await env.DB.prepare(`SELECT id,account_name,bank_name,branch_name,account_holder,account_last4,account_type,currency,opening_balance_paisa,status,notes,created_at,updated_at FROM bank_accounts ORDER BY id DESC`).all();
        return json({success:true,accounts:rows.results||[]});
      }
      if (bankPath === "/api/admin/bank/accounts" && request.method === "POST") {
        const auth=await bankAuth("payments.manage"); if(!auth) return json({success:false,message:"Bank management permission required"},403);
        const b=await readJson(request);
        const name=String(b.account_name||"").trim(), bank=String(b.bank_name||"").trim(), holder=String(b.account_holder||"").trim(), last4=String(b.account_last4||"").replace(/\D/g,"");
        const type=String(b.account_type||"business"), opening=Number(b.opening_balance||0);
        if(!name||!bank||!holder||last4.length<2||last4.length>4||!Number.isFinite(opening)||opening<0||opening>999999999) return json({success:false,message:"Valid account name, bank, holder, last 2â€“4 digits and opening balance are required"},400);
        if(!["business","collection","payout","reserve","other"].includes(type)) return json({success:false,message:"Invalid account type"},400);
        const result=await env.DB.prepare(`INSERT INTO bank_accounts(account_name,bank_name,branch_name,account_holder,account_last4,account_type,opening_balance_paisa,notes,created_by) VALUES(?,?,?,?,?,?,?,?,?)`)
          .bind(name,bank,String(b.branch_name||"").trim()||null,holder,last4,type,Math.round(opening*100),String(b.notes||"").trim()||null,Number(auth.sub)).run();
        const id=Number(result.meta?.last_row_id);
        const row=await env.DB.prepare("SELECT id,account_name,bank_name,branch_name,account_holder,account_last4,account_type,opening_balance_paisa,status FROM bank_accounts WHERE id=?").bind(id).first();
        await bankAudit("bank_account",id,"created",null,row,"Bank account created",auth.sub);
        return json({success:true,account:row},201);
      }
      const bankAccountMatch=bankPath.match(/^\/api\/admin\/bank\/accounts\/(\d+)$/);
      if(bankAccountMatch && request.method==="PATCH"){
        const auth=await bankAuth("payments.manage"); if(!auth) return json({success:false,message:"Bank management permission required"},403);
        const id=Number(bankAccountMatch[1]), b=await readJson(request), before=await env.DB.prepare("SELECT * FROM bank_accounts WHERE id=?").bind(id).first();
        if(!before) return json({success:false,message:"Bank account not found"},404);
        const allowedTypes=["business","collection","payout","reserve","other"];
        const status=b.status===undefined?before.status:String(b.status);
        if(!["active","inactive","archived"].includes(status)) return json({success:false,message:"Invalid account status"},400);
        const name=String(b.account_name??before.account_name).trim(), bank=String(b.bank_name??before.bank_name).trim();
        const holder=String(b.account_holder??before.account_holder).trim(), last4=String(b.account_last4??before.account_last4).replace(/\D/g,"");
        const type=String(b.account_type??before.account_type), opening=Number(b.opening_balance??(Number(before.opening_balance_paisa)/100));
        if(!name||!bank||!holder||last4.length<2||last4.length>4||!allowedTypes.includes(type)||!Number.isFinite(opening)||opening<0||opening>999999999) return json({success:false,message:"Valid account details are required"},400);
        await env.DB.prepare(`UPDATE bank_accounts SET account_name=?,bank_name=?,branch_name=?,account_holder=?,account_last4=?,account_type=?,opening_balance_paisa=?,notes=?,status=?,updated_at=CURRENT_TIMESTAMP WHERE id=?`)
          .bind(name,bank,String(b.branch_name??before.branch_name??"").trim()||null,holder,last4,type,Math.round(opening*100),String(b.notes??before.notes??"").trim()||null,status,id).run();
        const after=await env.DB.prepare("SELECT id,account_name,bank_name,branch_name,account_holder,account_last4,account_type,opening_balance_paisa,status,notes FROM bank_accounts WHERE id=?").bind(id).first();
        await bankAudit("bank_account",id,"updated",before,after,String(b.reason||"Account details/status updated"),auth.sub);
        return json({success:true,account:after});
      }

      if(bankPath==="/api/admin/bank/transactions" && request.method==="GET"){
        if(!(await bankAuth("payments.view"))) return json({success:false,message:"Bank viewing permission required"},403);
        const status=url.searchParams.get("status"), direction=url.searchParams.get("direction"), q=String(url.searchParams.get("q")||"").trim().slice(0,100);
        const limit=Math.min(250,Math.max(1,Number(url.searchParams.get("limit")||100)));
        let sql=`SELECT t.id,t.transaction_code,t.direction,t.category,t.bank_account_id,a.account_name,a.bank_name,t.related_order_id,t.counterparty_name,t.counterparty_type,t.counterparty_account_last4,t.amount_paisa,t.currency,t.transaction_date,t.reference_number,t.description,t.proof_reference,t.status,COALESCE(t.verification_note,t.review_note) AS verification_note,t.created_by AS created_by,u.name AS created_by_name,u.email AS created_by_email,COALESCE(t.verified_by,t.reviewed_by) AS verified_by,COALESCE(t.verified_at,t.reviewed_at) AS verified_at,t.created_at,t.updated_at FROM bank_transactions t LEFT JOIN bank_accounts a ON a.id=t.bank_account_id LEFT JOIN users u ON u.id=t.created_by WHERE 1=1`;
        const args=[]; if(["pending","verified","rejected","cancelled"].includes(status)){sql+=" AND t.status=?";args.push(status)} if(["incoming","outgoing"].includes(direction)){sql+=" AND t.direction=?";args.push(direction)} if(q){sql+=" AND (t.transaction_code LIKE ? OR t.counterparty_name LIKE ? OR t.reference_number LIKE ? OR CAST(t.related_order_id AS TEXT) LIKE ?)";args.push(`%${q}%`,`%${q}%`,`%${q}%`,`%${q}%`)}
        sql+=" ORDER BY t.transaction_date DESC,t.id DESC LIMIT ?";args.push(limit);
        const rows=await env.DB.prepare(sql).bind(...args).all(); return json({success:true,transactions:rows.results||[]});
      }
      if(bankPath==="/api/admin/bank/transactions" && request.method==="POST"){
        const auth=await bankAuth("payments.manage");if(!auth)return json({success:false,message:"Bank management permission required"},403);
        const b=await readJson(request), amount=bankPaisa(b.amount), direction=String(b.direction||""), category=String(b.category||"other"), type=String(b.counterparty_type||"other");
        const accountId=Number(b.bank_account_id), name=String(b.counterparty_name||"").trim(), date=String(b.transaction_date||"").trim();
        const allowedCategories=["order_payment","vendor_payout","rider_payout","employee_payroll","supplier_payment","company_expense","capital","refund","other"];
        if(!Number.isSafeInteger(accountId)||accountId<=0||!["incoming","outgoing"].includes(direction)||!allowedCategories.includes(category)||!name||!amount||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(date)||!["customer","vendor","rider","employee","supplier","other"].includes(type)) return json({success:false,message:"Select a bank account and provide valid transaction details"},400);
        const acct=await env.DB.prepare("SELECT id,status FROM bank_accounts WHERE id=?").bind(accountId).first();if(!acct||acct.status!=="active")return json({success:false,message:"Select an active bank account"},400);
        const code="OBB-"+Date.now().toString(36).toUpperCase()+"-"+crypto.randomUUID().slice(0,6).toUpperCase();
        const reference=String(b.reference_number||"").trim()||code;
        const superAdmin = await isSuperAdmin();
        const initialStatus = superAdmin ? "verified" : "pending";
        const verifiedAt = superAdmin ? new Date().toISOString() : null;
        const verifiedBy = superAdmin ? Number(auth.sub) : null;
        // reviewed_by must remain NULL at creation: the deployed D1 CHECK
        // constraint forbids a transaction creator from reviewing their own row.
        const reviewedBy = null;
        const reviewedAt = null;
        const result=await env.DB.prepare(`INSERT INTO bank_transactions(transaction_code,bank_account_id,direction,category,amount_paisa,currency,reference,counterparty,description,status,created_by,related_order_id,counterparty_name,counterparty_type,counterparty_account_last4,transaction_date,reference_number,proof_reference,verified_by,verified_at,reviewed_by,reviewed_at,updated_at) VALUES(?,?,?,?,?,'BDT',?,?,?,?,?,?,?,?,?,?,?,?,?,?,?, ?,CURRENT_TIMESTAMP)`)
          .bind(code,accountId,direction,category,amount,reference,name,String(b.description||"").trim()||null,initialStatus,Number(auth.sub),b.related_order_id?Number(b.related_order_id):null,name,type,String(b.counterparty_account_last4||"").replace(/\D/g,"").slice(-4)||null,date,reference,String(b.proof_reference||"").trim()||null,verifiedBy,verifiedAt,reviewedBy,reviewedAt).run();
        const id=Number(result.meta?.last_row_id), row=await env.DB.prepare("SELECT * FROM bank_transactions WHERE id=?").bind(id).first();
        await bankAudit("transaction",id,"created",null,row,superAdmin?"Super Admin created transaction; automatically verified":"Transaction recorded; awaiting verification",auth.sub);
        return json({success:true,transaction:row},201);
      }
      const bankTxMatch=bankPath.match(/^\/api\/admin\/bank\/transactions\/(\d+)\/(verify|reject)$/);
      if(bankTxMatch && request.method==="POST"){
        const auth=await bankAuth("payments.manage");if(!auth)return json({success:false,message:"Bank management permission required"},403);
        const id=Number(bankTxMatch[1]), action=bankTxMatch[2], b=await readJson(request), before=await env.DB.prepare("SELECT * FROM bank_transactions WHERE id=?").bind(id).first();
        if(!before)return json({success:false,message:"Transaction not found"},404);
        if(before.status!=="pending")return json({success:false,message:"Only pending transactions can be reviewed"},409);
        if(Number(before.created_by)===Number(auth.sub))return json({success:false,message:"The creator cannot verify or reject their own transaction"},403);
        const note=String(b.note||"").trim(); if(action==="reject"&&!note)return json({success:false,message:"A rejection reason is required"},400);
        const status=action==="verify"?"verified":"rejected";
        await env.DB.prepare("UPDATE bank_transactions SET status=?,verification_note=?,verified_by=?,verified_at=CURRENT_TIMESTAMP,review_note=?,reviewed_by=?,reviewed_at=CURRENT_TIMESTAMP,updated_at=CURRENT_TIMESTAMP WHERE id=? AND status='pending'").bind(status,note||null,Number(auth.sub),note||null,Number(auth.sub),id).run();
        const after=await env.DB.prepare("SELECT * FROM bank_transactions WHERE id=?").bind(id).first();
        await bankAudit("transaction",id,status,before,after,note,auth.sub);
        return json({success:true,transaction:after});
      }

      if(bankPath==="/api/admin/bank/reconciliation" && request.method==="GET"){
        if(!(await bankAuth("payments.view")))return json({success:false,message:"Bank viewing permission required"},403);
        const rows=await env.DB.prepare(`SELECT r.*,a.account_name,a.bank_name,t.transaction_code,t.amount_paisa AS matched_amount_paisa FROM bank_reconciliation_rows r JOIN bank_accounts a ON a.id=r.bank_account_id LEFT JOIN bank_transactions t ON t.id=r.matched_transaction_id ORDER BY r.statement_date DESC,r.id DESC LIMIT 250`).all();
        return json({success:true,rows:rows.results||[]});
      }
      if(bankPath==="/api/admin/bank/reconciliation" && request.method==="POST"){
        const auth=await bankAuth("payments.manage");if(!auth)return json({success:false,message:"Bank management permission required"},403);
        const b=await readJson(request), accountId=Number(b.bank_account_id), credit=Number(b.credit||0), debit=Number(b.debit||0), date=String(b.statement_date||"");
        const account=await env.DB.prepare("SELECT id FROM bank_accounts WHERE id=? AND status='active'").bind(accountId).first();
        if(!account||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(date)||credit<0||debit<0||(!credit&&!debit)||(credit>0&&debit>0)||!Number.isFinite(credit+debit)||credit>999999999||debit>999999999)return json({success:false,message:"Valid bank account, date and exactly one positive credit/debit amount are required"},400);
        const ref=String(b.statement_reference||"").trim()||null;
        let match=null, status="unmatched";
        if(ref){const found=await env.DB.prepare("SELECT id,amount_paisa,direction FROM bank_transactions WHERE reference_number=? ORDER BY id DESC LIMIT 2").bind(ref).all();if((found.results||[]).length===1){const x=found.results[0], expected=Math.round((credit||debit)*100);if(Number(x.amount_paisa)===expected&&((credit>0&&x.direction==="incoming")||(debit>0&&x.direction==="outgoing"))){match=x.id;status="matched"}else status="mismatch"}else if((found.results||[]).length>1)status="duplicate"}
        const result=await env.DB.prepare(`INSERT INTO bank_reconciliation_rows(bank_account_id,statement_date,statement_reference,description,credit_paisa,debit_paisa,matched_transaction_id,reconciliation_status,notes,imported_by) VALUES(?,?,?,?,?,?,?,?,?,?)`).bind(accountId,date,ref,String(b.description||"").trim()||null,Math.round(credit*100),Math.round(debit*100),match,status,String(b.notes||"").trim()||null,Number(auth.sub)).run();
        const id=Number(result.meta?.last_row_id), after=await env.DB.prepare("SELECT * FROM bank_reconciliation_rows WHERE id=?").bind(id).first();await bankAudit("reconciliation",id,"statement_row_added",null,after,"Statement row recorded",auth.sub);
        return json({success:true,row:after},201);
      }
      if(bankPath==="/api/admin/bank/audit" && request.method==="GET"){
        if(!(await bankAuth("payments.view")))return json({success:false,message:"Bank audit viewing permission required"},403);
        const rows=await env.DB.prepare(`SELECT e.id,e.entity_type,e.entity_id,e.action,e.before_json,e.after_json,e.reason,e.occurred_at,u.name AS actor_name FROM bank_audit_events e LEFT JOIN users u ON u.id=e.actor_user_id ORDER BY e.id DESC LIMIT 250`).all();
        return json({success:true,events:rows.results||[]});
      }

      // ADMIN: LOAD ALL PAYMENTS
      if (url.pathname === "/api/admin/payments" && request.method === "GET") {
        try {
          if (!(await isAdmin("payments.view"))) {
            return json({success:false,message:"Payment viewing permission required"},403);
          }

          const result = await env.DB.prepare(`
            SELECT
              o.id,
              o.total_amount,
              o.payment_method,
              o.payment_status,
              o.order_status,
              o.created_at,
              p.transaction_id
            FROM orders o
            LEFT JOIN payments p ON p.order_id = o.id
            ORDER BY o.id DESC
            LIMIT 100
          `).all();

          return json({
            success: true,
            orders: result.results || []
          });

        } catch (error) {
          console.error("ADMIN PAYMENT LIST ERROR:", error);

          return json({
            success: false,
            message: "Payment list load failed"
          }, 500);
        }
      }

      // ADMIN: MANUAL PAYMENT STATUS CHANGES ARE DISABLED
      // Payment state must be changed only by a verified COD collection or a
      // trusted payment-provider callback. Direct admin toggles are unsafe
      // because they bypass transaction evidence and reconciliation audit.
      if (url.pathname === "/api/admin/payments/update" && request.method === "POST") {
        if (!(await isAdmin())) {
          return json({ success: false, message: "Admin access required" }, 403);
        }
        return json({
          success: false,
          message: "Manual payment status changes are disabled. Use verified COD collection or the approved payment-provider reconciliation flow."
        }, 409);
      }

      // SIGNUP EMAIL OTP: Resend in live mode, isolated test OTP in Staging.
      if (url.pathname === "/api/auth/otp/email/request" && request.method === "POST") {
        const body = await readJson(request);
        const email = String(body.email || "").trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
          return json({success:false,message:"à¦¸à¦ à¦¿à¦• à¦‡à¦®à§‡à¦‡à¦² à¦ à¦¿à¦•à¦¾à¦¨à¦¾ à¦¦à¦¿à¦¨"},400);
        }
        // Existing verified accounts cannot request signup OTP. An unverified
        // account may recover its email by proving control of the same address.
        const existing = await env.DB.prepare(
          "SELECT id,email_verified FROM users WHERE lower(email)=? LIMIT 1"
        ).bind(email).first();
        if (existing && Number(existing.email_verified) === 1) {
          return json({success:false,message:"à¦à¦‡ à¦‡à¦®à§‡à¦‡à¦² à¦¦à¦¿à§Ÿà§‡ à¦‡à¦¤à¦¿à¦®à¦§à§à¦¯à§‡ à¦¯à¦¾à¦šà¦¾à¦‡à¦•à§ƒà¦¤ à¦…à§à¦¯à¦¾à¦•à¦¾à¦‰à¦¨à§à¦Ÿ à¦†à¦›à§‡"},409);
        }
        const ip = request.headers.get("CF-Connecting-IP") || "missing-ip";
        const daily = await env.DB.prepare("SELECT COUNT(*) AS total FROM signup_otp_request_log WHERE channel='email' AND destination=? AND created_at >= datetime('now','-1 day')").bind(email).first();
        if (Number(daily?.total || 0) >= 5) return json({success:false,message:"à¦†à¦œà¦•à§‡à¦° à¦‡à¦®à§‡à¦‡à¦² OTP à¦¸à§€à¦®à¦¾ à¦¶à§‡à¦· à¦¹à§Ÿà§‡à¦›à§‡"},429);
        const recent = await env.DB.prepare("SELECT created_at FROM signup_otp_verifications WHERE channel='email' AND destination=?").bind(email).first();
        if (recent) {
          const age=(Date.now()-new Date(String(recent.created_at).replace(" ","T")+"Z").getTime())/1000;
          if (Number.isFinite(age)&&age<60) return json({success:false,message:"à¦¨à¦¤à§à¦¨ OTP à¦¨à§‡à¦“à§Ÿà¦¾à¦° à¦†à¦—à§‡ à§¬à§¦ à¦¸à§‡à¦•à§‡à¦¨à§à¦¡ à¦…à¦ªà§‡à¦•à§à¦·à¦¾ à¦•à¦°à§à¦¨"},429);
        }
        const ipDaily = await env.DB.prepare("SELECT COUNT(*) AS total FROM signup_otp_request_log WHERE channel='email' AND ip_hash=? AND created_at >= datetime('now','-1 day')").bind(await makeLoginRateKey("signup-email-ip",ip)).first();
        if (Number(ipDaily?.total || 0) >= 20) return json({success:false,message:"à¦à¦‡ à¦¨à§‡à¦Ÿà¦“à§Ÿà¦¾à¦°à§à¦• à¦¥à§‡à¦•à§‡ OTP à¦…à¦¨à§à¦°à§‹à¦§à§‡à¦° à¦¸à§€à¦®à¦¾ à¦¶à§‡à¦· à¦¹à§Ÿà§‡à¦›à§‡"},429);
        const digits=String(crypto.getRandomValues(new Uint32Array(1))[0]%1000000).padStart(6,"0");
        const key=await getAuthKey();
        const digest=await crypto.subtle.sign("HMAC",key,encoder.encode("email:"+email+":"+digits));
        const otpHash=toBase64Url(new Uint8Array(digest));
        await env.DB.batch([
          env.DB.prepare("INSERT INTO signup_otp_verifications(channel,destination,otp_hash,expires_at,verified_at,attempts,created_at) VALUES('email',?,?,datetime('now','+5 minutes'),NULL,0,datetime('now')) ON CONFLICT(channel,destination) DO UPDATE SET otp_hash=excluded.otp_hash,expires_at=excluded.expires_at,verified_at=NULL,attempts=0,created_at=datetime('now')").bind(email,otpHash),
          env.DB.prepare("INSERT INTO signup_otp_request_log(channel,destination,ip_hash,created_at) VALUES('email',?,?,datetime('now'))").bind(email,await makeLoginRateKey("signup-email-ip",ip))
        ]);
        if (env.APP_ENV === "staging" && env.OTP_MODE === "test") {
          return json({success:true,message:"à¦ªà¦°à§€à¦•à§à¦·à¦¾à¦®à§‚à¦²à¦• à¦‡à¦®à§‡à¦‡à¦² OTP à¦¤à§ˆà¦°à¦¿ à¦¹à§Ÿà§‡à¦›à§‡",test_otp:digits,expires_in_seconds:300,mode:"test"},201);
        }
        if (!env.RESEND_API_KEY || !env.OTP_FROM_EMAIL) {
          await env.DB.prepare("DELETE FROM signup_otp_verifications WHERE channel='email' AND destination=? AND otp_hash=?").bind(email,otpHash).run();
          return json({success:false,message:"à¦‡à¦®à§‡à¦‡à¦² OTP à¦ªà¦¾à¦ à¦¾à¦¨à§‹à¦° Provider à¦à¦–à¦¨à§‹ à¦•à¦¨à¦«à¦¿à¦—à¦¾à¦° à¦•à¦°à¦¾ à¦¹à§Ÿà¦¨à¦¿"},503);
        }
        const sent=await fetch("https://api.resend.com/emails",{
          method:"POST",
          headers:{"Authorization":"Bearer "+env.RESEND_API_KEY,"Content-Type":"application/json"},
          body:JSON.stringify({from:env.OTP_FROM_EMAIL,to:[email],subject:"OnlineBazar verification code",text:"Your OnlineBazar verification code is "+digits+". It expires in 5 minutes. Do not share this code."})
        });
        if (!sent.ok) {
          await env.DB.prepare("DELETE FROM signup_otp_verifications WHERE channel='email' AND destination=? AND otp_hash=?").bind(email,otpHash).run();
          console.error("SIGNUP EMAIL OTP PROVIDER ERROR",sent.status);
          return json({success:false,message:"à¦‡à¦®à§‡à¦‡à¦²à§‡ OTP à¦ªà¦¾à¦ à¦¾à¦¨à§‹ à¦¯à¦¾à§Ÿà¦¨à¦¿à¥¤ à¦ªà¦°à§‡ à¦†à¦¬à¦¾à¦° à¦šà§‡à¦·à§à¦Ÿà¦¾ à¦•à¦°à§à¦¨"},502);
        }
        return json({success:true,message:"à¦†à¦ªà¦¨à¦¾à¦° à¦‡à¦®à§‡à¦‡à¦²à§‡ OTP à¦ªà¦¾à¦ à¦¾à¦¨à§‹ à¦¹à§Ÿà§‡à¦›à§‡",expires_in_seconds:300,mode:"live"},201);
      }

      // SIGNUP EMAIL OTP VERIFICATION
      if (url.pathname === "/api/auth/otp/email/verify" && request.method === "POST") {
        const body=await readJson(request);
        const email=String(body.email||"").trim().toLowerCase();
        const otp=String(body.otp||"").trim().replace(/[à§¦-à§¯]/g,d=>String("à§¦à§§à§¨à§©à§ªà§«à§¬à§­à§®à§¯".indexOf(d)));
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!/^[0-9]{6}$/.test(otp)) return json({success:false,message:"à¦¸à¦ à¦¿à¦• à¦‡à¦®à§‡à¦‡à¦² à¦“ à§¬ à¦¸à¦‚à¦–à§à¦¯à¦¾à¦° OTP à¦¦à¦¿à¦¨"},400);
        const record=await env.DB.prepare("SELECT otp_hash,expires_at,attempts,verified_at FROM signup_otp_verifications WHERE channel='email' AND destination=?").bind(email).first();
        if(!record)return json({success:false,message:"à¦‡à¦®à§‡à¦‡à¦² OTP à¦ªà¦¾à¦“à§Ÿà¦¾ à¦¯à¦¾à§Ÿà¦¨à¦¿; à¦¨à¦¤à§à¦¨ OTP à¦¨à¦¿à¦¨"},404);
        if(record.verified_at)return json({success:true,message:"à¦‡à¦®à§‡à¦‡à¦² à¦‡à¦¤à¦¿à¦®à¦§à§à¦¯à§‡ à¦¯à¦¾à¦šà¦¾à¦‡ à¦•à¦°à¦¾ à¦¹à§Ÿà§‡à¦›à§‡"});
        if(Number(record.attempts)>=5)return json({success:false,message:"OTP à¦¯à¦¾à¦šà¦¾à¦‡à§Ÿà§‡à¦° à¦¸à§€à¦®à¦¾ à¦¶à§‡à¦·; à¦¨à¦¤à§à¦¨ OTP à¦¨à¦¿à¦¨"},429);
        const expiry=Date.parse(String(record.expires_at).replace(" ","T")+"Z");
        if(!Number.isFinite(expiry)||expiry<Date.now())return json({success:false,message:"OTP-à¦à¦° à¦®à§‡à§Ÿà¦¾à¦¦ à¦¶à§‡à¦·; à¦¨à¦¤à§à¦¨ OTP à¦¨à¦¿à¦¨"},410);
        const key=await getAuthKey();
        const digest=await crypto.subtle.sign("HMAC",key,encoder.encode("email:"+email+":"+otp));
        const candidate=toBase64Url(new Uint8Array(digest));
        if(candidate!==record.otp_hash){
          const failed=await env.DB.prepare("UPDATE signup_otp_verifications SET attempts=attempts+1 WHERE channel='email' AND destination=? AND verified_at IS NULL AND attempts<5 AND expires_at>datetime('now') RETURNING attempts").bind(email).first();
          if(!failed)return json({success:false,message:"OTP-à¦à¦° à¦®à§‡à§Ÿà¦¾à¦¦ à¦¶à§‡à¦· à¦…à¦¥à¦¬à¦¾ à¦¯à¦¾à¦šà¦¾à¦‡à§Ÿà§‡à¦° à¦¸à§€à¦®à¦¾ à¦¶à§‡à¦·"},429);
          return json({success:false,message:"OTP à¦¸à¦ à¦¿à¦• à¦¨à§Ÿ"},400);
        }
        const verified=await env.DB.prepare("UPDATE signup_otp_verifications SET verified_at=datetime('now') WHERE channel='email' AND destination=? AND otp_hash=? AND verified_at IS NULL AND attempts<5 AND expires_at>datetime('now') RETURNING destination").bind(email,record.otp_hash).first();
        if(!verified)return json({success:false,message:"OTP à¦‡à¦¤à¦¿à¦®à¦§à§à¦¯à§‡ à¦¬à§à¦¯à¦¬à¦¹à§ƒà¦¤, à¦®à§‡à§Ÿà¦¾à¦¦à§‹à¦¤à§à¦¤à§€à¦°à§à¦£ à¦…à¦¥à¦¬à¦¾ à¦¯à¦¾à¦šà¦¾à¦‡à§Ÿà§‡à¦° à¦¸à§€à¦®à¦¾ à¦¶à§‡à¦·"},409);
        // Completing this fresh OTP challenge also verifies a pre-existing
        // unverified account. No account data or password is changed.
        await env.DB.prepare(
          "UPDATE users SET email_verified=1 WHERE lower(email)=? AND email_verified=0"
        ).bind(email).run();
        return json({success:true,message:"à¦‡à¦®à§‡à¦‡à¦² à¦¯à¦¾à¦šà¦¾à¦‡ à¦¸à¦«à¦² à¦¹à§Ÿà§‡à¦›à§‡"});
      }

      // OTP: REQUEST PHONE VERIFICATION (TEST MODE ONLY UNTIL GP CMP IS CONFIGURED)
      if (url.pathname === "/api/auth/otp/request" && request.method === "POST") {
        const body = await readJson(request);
        const phone = String(body.phone || "").trim();
        if (!/^\+[1-9]\d{7,14}$/.test(phone)) {
          return json({ success:false, message:"à¦«à§‹à¦¨ à¦¨à¦®à§à¦¬à¦° E.164 à¦«à¦°à¦®à§à¦¯à¦¾à¦Ÿà§‡ à¦¦à¦¿à¦¨, à¦¯à§‡à¦®à¦¨ +8801XXXXXXXXX" },400);
        }
        const existing = await env.DB.prepare("SELECT id FROM users WHERE phone=?").bind(phone).first();
        if (existing) return json({success:false,message:"à¦à¦‡ à¦«à§‹à¦¨ à¦¨à¦®à§à¦¬à¦° à¦¦à¦¿à§Ÿà§‡ à¦‡à¦¤à¦¿à¦®à¦§à§à¦¯à§‡ à¦…à§à¦¯à¦¾à¦•à¦¾à¦‰à¦¨à§à¦Ÿ à¦†à¦›à§‡"},409);
        // Enforce both per-phone and per-IP limits before generating or sending an OTP.
        await env.DB.prepare("DELETE FROM otp_request_limits WHERE updated_at < datetime('now','-1 day')").run();
        const clientIp = request.headers.get("CF-Connecting-IP") || "missing-ip";
        const phoneRateKey = await makeLoginRateKey("otp-phone", phone);
        const ipRateKey = await makeLoginRateKey("otp-ip", clientIp);
        const phoneBlocked = await recordOtpRequestAttempt(phoneRateKey, 3);
        const ipBlocked = await recordOtpRequestAttempt(ipRateKey, 10);
        if (phoneBlocked || ipBlocked) {
          return json({success:false,message:"OTP à¦…à¦¨à§à¦°à§‹à¦§à§‡à¦° à¦¸à§€à¦®à¦¾ à¦¶à§‡à¦· à¦¹à§Ÿà§‡à¦›à§‡à¥¤ à¦à¦• à¦˜à¦£à§à¦Ÿà¦¾ à¦ªà¦°à§‡ à¦†à¦¬à¦¾à¦° à¦šà§‡à¦·à§à¦Ÿà¦¾ à¦•à¦°à§à¦¨à¥¤"},429);
        }
        await env.DB.prepare("DELETE FROM otp_request_log WHERE created_at < datetime('now','-7 days')").run();
        const recent = await env.DB.prepare("SELECT created_at FROM otp_verifications WHERE phone=? ORDER BY created_at DESC LIMIT 1").bind(phone).first();
        if (recent) {
          const age = (Date.now() - new Date(recent.created_at.replace(" ","T")+"Z").getTime()) / 1000;
          if (Number.isFinite(age) && age < 60) return json({success:false,message:"à¦¨à¦¤à§à¦¨ OTP à¦ªà¦¾à¦ à¦¾à¦¨à§‹à¦° à¦†à¦—à§‡ à§¬à§¦ à¦¸à§‡à¦•à§‡à¦¨à§à¦¡ à¦…à¦ªà§‡à¦•à§à¦·à¦¾ à¦•à¦°à§à¦¨"},429);
        }
        const daily = await env.DB.prepare("SELECT COUNT(*) AS total FROM otp_request_log WHERE phone=? AND created_at >= datetime('now','-1 day')").bind(phone).first();
        if (Number(daily?.total || 0) >= 5) return json({success:false,message:"à¦†à¦œà¦•à§‡à¦° OTP à¦¸à§€à¦®à¦¾ à¦¶à§‡à¦· à¦¹à§Ÿà§‡à¦›à§‡"},429);
        if (env.APP_ENV !== "staging" || env.OTP_MODE !== "test") return json({success:false,message:"SMS Provider à¦à¦–à¦¨à§‹ à¦¸à¦‚à¦¯à§à¦•à§à¦¤ à¦¹à§Ÿà¦¨à¦¿à¥¤ GP CMP API à¦¯à§à¦•à§à¦¤ à¦¹à¦²à§‡ OTP à¦ªà¦¾à¦ à¦¾à¦¨à§‹ à¦¯à¦¾à¦¬à§‡à¥¤"},503);
        const digits = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6,"0");
        const key = await getAuthKey();
        const digest = await crypto.subtle.sign("HMAC",key,encoder.encode(phone+":"+digits));
        const otpHash = toBase64Url(new Uint8Array(digest));
        await env.DB.batch([env.DB.prepare(`INSERT INTO otp_verifications(phone,otp_hash,expires_at,verified_at,attempts,created_at) VALUES(?,?,datetime('now','+5 minutes'),NULL,0,datetime('now')) ON CONFLICT(phone) DO UPDATE SET otp_hash=excluded.otp_hash,expires_at=excluded.expires_at,verified_at=NULL,attempts=0,created_at=datetime('now')`).bind(phone,otpHash),env.DB.prepare(`INSERT INTO otp_request_log(phone,created_at) VALUES(?,datetime('now'))`).bind(phone)]);
        return json({success:true,message:"à¦ªà¦°à§€à¦•à§à¦·à¦¾à¦®à§‚à¦²à¦• OTP à¦¤à§ˆà¦°à¦¿ à¦¹à§Ÿà§‡à¦›à§‡; à¦²à¦¾à¦‡à¦­ SMS à¦à¦–à¦¨à§‹ à¦šà¦¾à¦²à§ à¦¨à§Ÿ",test_otp:digits,expires_in_seconds:300,mode:"test"},201);
      }

      // OTP: VERIFY PHONE
      if (url.pathname === "/api/auth/otp/verify" && request.method === "POST") {
        const body = await readJson(request);
        const phone = String(body.phone || "").trim();
        const otp = String(body.otp || "").trim().replace(/[à§¦-à§¯]/g, d => String("à§¦à§§à§¨à§©à§ªà§«à§¬à§­à§®à§¯".indexOf(d)));
        if (!/^\+[1-9]\d{7,14}$/.test(phone) || !/^\d{6}$/.test(otp)) return json({success:false,message:"à¦¸à¦ à¦¿à¦• à¦«à§‹à¦¨ à¦¨à¦®à§à¦¬à¦° à¦“ à§¬ à¦¸à¦‚à¦–à§à¦¯à¦¾à¦° OTP à¦¦à¦¿à¦¨"},400);
        const record = await env.DB.prepare("SELECT otp_hash,expires_at,attempts,verified_at FROM otp_verifications WHERE phone=?").bind(phone).first();
        if (!record) return json({success:false,message:"OTP à¦ªà¦¾à¦“à§Ÿà¦¾ à¦¯à¦¾à§Ÿà¦¨à¦¿; à¦¨à¦¤à§à¦¨ OTP à¦¨à¦¿à¦¨"},404);
        if (record.verified_at) return json({success:true,message:"à¦«à§‹à¦¨ à¦¨à¦®à§à¦¬à¦° à¦‡à¦¤à¦¿à¦®à¦§à§à¦¯à§‡ à¦¯à¦¾à¦šà¦¾à¦‡ à¦•à¦°à¦¾ à¦¹à§Ÿà§‡à¦›à§‡"});
        if (Number(record.attempts) >= 5) return json({success:false,message:"OTP à¦¯à¦¾à¦šà¦¾à¦‡à§Ÿà§‡à¦° à¦¸à§€à¦®à¦¾ à¦¶à§‡à¦·; à¦¨à¦¤à§à¦¨ OTP à¦¨à¦¿à¦¨"},429);
        const expiry = Date.parse(String(record.expires_at).replace(" ","T")+"Z");
        if (!Number.isFinite(expiry) || expiry < Date.now()) return json({success:false,message:"OTP-à¦à¦° à¦®à§‡à§Ÿà¦¾à¦¦ à¦¶à§‡à¦·; à¦¨à¦¤à§à¦¨ OTP à¦¨à¦¿à¦¨"},410);
        const key = await getAuthKey();
        const digest = await crypto.subtle.sign("HMAC",key,encoder.encode(phone+":"+otp));
        const candidate = toBase64Url(new Uint8Array(digest));
        if (candidate !== record.otp_hash) {
          const failedAttempt = await env.DB.prepare(`
            UPDATE otp_verifications
            SET attempts = attempts + 1
            WHERE phone = ?
              AND verified_at IS NULL
              AND attempts < 5
              AND expires_at > datetime('now')
            RETURNING attempts
          `).bind(phone).first();
          if (!failedAttempt) {
            return json({success:false,message:"OTP-à¦à¦° à¦®à§‡à§Ÿà¦¾à¦¦ à¦¶à§‡à¦· à¦…à¦¥à¦¬à¦¾ à¦¯à¦¾à¦šà¦¾à¦‡à§Ÿà§‡à¦° à¦¸à§€à¦®à¦¾ à¦¶à§‡à¦·"},429);
          }
          return json({success:false,message:"OTP à¦¸à¦ à¦¿à¦• à¦¨à§Ÿ"},400);
        }
        const verified = await env.DB.prepare(`
          UPDATE otp_verifications
          SET verified_at = datetime('now')
          WHERE phone = ?
            AND otp_hash = ?
            AND verified_at IS NULL
            AND attempts < 5
            AND expires_at > datetime('now')
          RETURNING phone
        `).bind(phone,record.otp_hash).first();
        if (!verified) {
          return json({success:false,message:"OTP à¦‡à¦¤à¦¿à¦®à¦§à§à¦¯à§‡ à¦¬à§à¦¯à¦¬à¦¹à§ƒà¦¤, à¦®à§‡à§Ÿà¦¾à¦¦à§‹à¦¤à§à¦¤à§€à¦°à§à¦£ à¦…à¦¥à¦¬à¦¾ à¦¯à¦¾à¦šà¦¾à¦‡à§Ÿà§‡à¦° à¦¸à§€à¦®à¦¾ à¦¶à§‡à¦·"},409);
        }
        return json({success:true,message:"à¦«à§‹à¦¨ à¦¨à¦®à§à¦¬à¦° à¦¯à¦¾à¦šà¦¾à¦‡ à¦¸à¦«à¦² à¦¹à§Ÿà§‡à¦›à§‡"});
      }

      // USER REGISTRATION API: REQUIRED VERIFIED EMAIL + OPTIONAL VERIFIED E.164 PHONE
      if (url.pathname === "/api/auth/register" && request.method === "POST") {
        try {
          const body = await readJson(request);
          const name = String(body.name || "").trim();
          const emailRaw = String(body.email || "").trim().toLowerCase();
          const email = emailRaw || null;
          const phoneRaw = String(body.phone || "").trim();
          const phone = phoneRaw || null;
          const password = String(body.password || "");
          const role = String(body.role || "buyer").trim();
          const shopName = String(body.shop_name || "").trim();
          const shopDescription = String(body.shop_description || "").trim();
          const address = String(body.address || "").trim();
          if (!name || name.length > 100) return json({success:false,message:"à¦¸à¦ à¦¿à¦• à¦¨à¦¾à¦® à¦¦à¦¿à¦¨"},400);
          if (!email) return json({success:false,message:"à¦²à¦—à¦‡à¦¨à§‡à¦° à¦œà¦¨à§à¦¯ à¦à¦•à¦Ÿà¦¿ à¦‡à¦®à§‡à¦‡à¦² à¦ à¦¿à¦•à¦¾à¦¨à¦¾ à¦¦à¦¿à¦¤à§‡ à¦¹à¦¬à§‡"},400);
          if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({success:false,message:"à¦¸à¦ à¦¿à¦• à¦‡à¦®à§‡à¦‡à¦² à¦¦à¦¿à¦¨"},400);
          if (phone && !/^\+[1-9]\d{7,14}$/.test(phone)) return json({success:false,message:"à¦«à§‹à¦¨ à¦¨à¦®à§à¦¬à¦° E.164 à¦«à¦°à¦®à§à¦¯à¦¾à¦Ÿà§‡ à¦¦à¦¿à¦¨, à¦¯à§‡à¦®à¦¨ +8801XXXXXXXXX"},400);
          if (password.length < 10 || password.length > 128) return json({success:false,message:"à¦ªà¦¾à¦¸à¦“à¦¯à¦¼à¦¾à¦°à§à¦¡ à¦•à¦®à¦ªà¦•à§à¦·à§‡ à§§à§¦ à¦…à¦•à§à¦·à¦°à§‡à¦° à¦¹à¦¤à§‡ à¦¹à¦¬à§‡"},400);
          if (!["buyer","vendor","delivery_man"].includes(role)) return json({success:false,message:"Invalid account role"},400);
          if (role === "vendor" && !shopName) return json({success:false,message:"à¦¦à§‹à¦•à¦¾à¦¨à§‡à¦° à¦¨à¦¾à¦® à¦¦à¦¿à¦¨"},400);
          const passwordHash = await hashPassword(password);
          // Create the account/profile and consume the verified OTP in one D1 batch.
          // The INSERT ... SELECT guard prevents concurrent registrations from reusing
          // one verified phone challenge; any profile/unique constraint failure rolls
          // back the OTP deletion together with the account creation.
          const registrationStatements = [
            env.DB.prepare(`
              INSERT INTO users(name,email,phone,password_hash,role,email_verified,phone_verified,created_at)
              SELECT ?,?,?,?,?,1,?,datetime('now')
              WHERE EXISTS (
                SELECT 1 FROM signup_otp_verifications
                WHERE channel='email' AND destination=?
                  AND verified_at IS NOT NULL
                  AND verified_at >= datetime('now','-15 minutes')
              )
              AND (? IS NULL OR EXISTS (
                SELECT 1 FROM otp_verifications
                WHERE phone=?
                  AND verified_at IS NOT NULL
                  AND verified_at >= datetime('now','-15 minutes')
              ))
              RETURNING id
            `).bind(name,email,phone,passwordHash,role,phone?1:0,email,phone,phone)
          ];
          if (role === "vendor") {
            registrationStatements.push(env.DB.prepare(`
              INSERT INTO vendor_profiles(user_id,shop_name,shop_description,address,approval_status,created_at)
              SELECT id,?,?,?,'pending',datetime('now')
              FROM users WHERE email IS ? AND phone IS ? AND role='vendor'
            `).bind(shopName,shopDescription,address,email,phone));
          }
          if (role === "delivery_man") {
            registrationStatements.push(env.DB.prepare(`
              INSERT INTO delivery_profiles(user_id,vehicle_type,vehicle_number,address,approval_status,created_at)
              SELECT id,?,?,?,'pending',datetime('now')
              FROM users WHERE email IS ? AND phone IS ? AND role='delivery_man'
            `).bind(String(body.vehicle_type||""),String(body.vehicle_number||""),address,email,phone));
          }
          const registrationProfile = {
            name, email, phone, address,
            ...(role === "vendor" ? {shop_name:shopName,shop_description:shopDescription} : {}),
            ...(role === "delivery_man" ? {vehicle_type:String(body.vehicle_type||""),vehicle_number:String(body.vehicle_number||"")} : {})
          };
          registrationStatements.push(env.DB.prepare(`
            INSERT INTO account_profile_history
              (user_id,profile_role,event_type,before_json,after_json,occurred_at)
            SELECT id,?,'registered',NULL,?,datetime('now')
            FROM users WHERE email IS ? AND role=?
          `).bind(role,JSON.stringify(registrationProfile),email,role));
          registrationStatements.push(env.DB.prepare(`
            DELETE FROM signup_otp_verifications
            WHERE channel='email' AND destination=?
              AND verified_at IS NOT NULL
              AND verified_at >= datetime('now','-15 minutes')
              AND EXISTS (SELECT 1 FROM users WHERE email=? AND password_hash=?)
          `).bind(email,email,passwordHash));
          if (phone) {
            registrationStatements.push(env.DB.prepare(`
              DELETE FROM otp_verifications
              WHERE phone=?
                AND verified_at IS NOT NULL
                AND verified_at >= datetime('now','-15 minutes')
                AND EXISTS (SELECT 1 FROM users WHERE email=? AND password_hash=?)
            `).bind(phone,email,passwordHash));
          }
          await env.DB.batch(registrationStatements);

          // D1 batch metadata is not a reliable way to identify the row produced
          // by INSERT ... SELECT ... RETURNING across all Worker runtime versions.
          // Confirm the committed account directly instead of treating missing
          // last_row_id/changes metadata as an OTP failure.
          const createdUser = await env.DB.prepare(
            "SELECT id FROM users WHERE email=? AND password_hash=? AND role=? LIMIT 1"
          ).bind(email,passwordHash,role).first();
          const userId = Number(createdUser?.id || 0);
          if (!userId) {
            return json({success:false,message:"à¦…à§à¦¯à¦¾à¦•à¦¾à¦‰à¦¨à§à¦Ÿ à¦¤à§ˆà¦°à¦¿à¦° à¦†à¦—à§‡ à¦¨à¦¤à§à¦¨ OTP à¦¯à¦¾à¦šà¦¾à¦‡ à¦•à¦°à§à¦¨"},403);
          }
          const user = {id:userId,name,email,phone,role};
          const token = await createAuthToken(user);
          return json({success:true,message:role==="vendor"?"à¦¬à¦¿à¦•à§à¦°à§‡à¦¤à¦¾à¦° à¦…à§à¦¯à¦¾à¦•à¦¾à¦‰à¦¨à§à¦Ÿ à¦¤à§ˆà¦°à¦¿ à¦¹à§Ÿà§‡à¦›à§‡; Admin à¦…à¦¨à§à¦®à§‹à¦¦à¦¨à§‡à¦° à¦…à¦ªà§‡à¦•à§à¦·à¦¾à§Ÿ à¦†à¦›à§‡":role==="delivery_man"?"à¦¡à§‡à¦²à¦¿à¦­à¦¾à¦°à¦¿ à¦…à§à¦¯à¦¾à¦•à¦¾à¦‰à¦¨à§à¦Ÿ à¦¤à§ˆà¦°à¦¿ à¦¹à§Ÿà§‡à¦›à§‡; Admin à¦…à¦¨à§à¦®à§‹à¦¦à¦¨à§‡à¦° à¦…à¦ªà§‡à¦•à§à¦·à¦¾à§Ÿ à¦†à¦›à§‡":"à¦…à§à¦¯à¦¾à¦•à¦¾à¦‰à¦¨à§à¦Ÿ à¦¸à¦«à¦²à¦­à¦¾à¦¬à§‡ à¦¤à§ˆà¦°à¦¿ à¦¹à§Ÿà§‡à¦›à§‡",token,user,approval_status:role==="buyer"?null:"pending"},201);
        } catch (error) {
          const bodyFailure = bodyErrorResponse(error);
          if (bodyFailure) return bodyFailure;
          if (String(error.message||"").includes("UNIQUE constraint failed")) return json({success:false,message:"à¦à¦‡ à¦‡à¦®à§‡à¦‡à¦² à¦…à¦¥à¦¬à¦¾ à¦«à§‹à¦¨ à¦¨à¦®à§à¦¬à¦° à¦¦à¦¿à§Ÿà§‡ à¦†à¦—à§‡ à¦…à§à¦¯à¦¾à¦•à¦¾à¦‰à¦¨à§à¦Ÿ à¦–à§‹à¦²à¦¾ à¦¹à§Ÿà§‡à¦›à§‡"},409);
          return json({success:false,message:"à¦…à§à¦¯à¦¾à¦•à¦¾à¦‰à¦¨à§à¦Ÿ à¦¤à§ˆà¦°à¦¿ à¦•à¦°à¦¤à§‡ à¦¸à¦®à¦¸à§à¦¯à¦¾ à¦¹à§Ÿà§‡à¦›à§‡"},500);
        }
      }

      // BUYER: EDIT OWN PROFILE. A changed phone must have a verified OTP challenge.
      if (url.pathname === "/api/buyer/profile" && request.method === "PATCH") {
        const auth = await readAuthToken();
        if (!auth || auth.role !== "buyer") return json({success:false,message:"Buyer à¦²à¦—à¦‡à¦¨ à¦ªà§à¦°à§Ÿà§‹à¦œà¦¨"},401);
        const body = await readJson(request);
        const name = String(body.name || "").trim();
        const phone = String(body.phone || "").trim();
        if (!name || name.length > 100) return json({success:false,message:"à§§â€“à§§à§¦à§¦ à¦…à¦•à§à¦·à¦°à§‡à¦° à¦ªà§‚à¦°à§à¦£ à¦¨à¦¾à¦® à¦¦à¦¿à¦¨"},400);
        const current = await env.DB.prepare("SELECT name,email,phone FROM users WHERE id=? AND role='buyer'").bind(auth.sub).first();
        if (!current) return json({success:false,message:"Buyer à¦…à§à¦¯à¦¾à¦•à¦¾à¦‰à¦¨à§à¦Ÿ à¦ªà¦¾à¦“à§Ÿà¦¾ à¦¯à¦¾à§Ÿà¦¨à¦¿"},404);
        if (phone && phone !== String(current.phone || "")) {
          const owner=await env.DB.prepare("SELECT id FROM users WHERE phone=? AND id<>?").bind(phone,auth.sub).first();
          if(owner) return json({success:false,message:"à¦à¦‡ à¦«à§‹à¦¨ à¦¨à¦®à§à¦¬à¦°à¦Ÿà¦¿ à¦…à¦¨à§à¦¯ à¦…à§à¦¯à¦¾à¦•à¦¾à¦‰à¦¨à§à¦Ÿà§‡ à¦¬à§à¦¯à¦¬à¦¹à§ƒà¦¤ à¦¹à¦šà§à¦›à§‡"},409);
          if (!/^\+[1-9]\d{7,14}$/.test(phone)) return json({success:false,message:"à¦«à§‹à¦¨ à¦¨à¦®à§à¦¬à¦° E.164 à¦«à¦°à¦®à§à¦¯à¦¾à¦Ÿà§‡ à¦¦à¦¿à¦¨"},400);
          const result = await env.DB.batch([
            env.DB.prepare("UPDATE users SET name=?,phone=?,phone_verified=1 WHERE id=? AND role='buyer' AND EXISTS (SELECT 1 FROM otp_verifications WHERE phone=? AND verified_at IS NOT NULL AND expires_at>datetime('now') AND attempts<5) RETURNING id").bind(name,phone,auth.sub,phone),
            env.DB.prepare("DELETE FROM otp_verifications WHERE phone=? AND verified_at IS NOT NULL AND expires_at>datetime('now')").bind(phone)
          ]);
          if (!result?.[0]?.results?.length && Number(result?.[0]?.meta?.changes||0)!==1) {
            const owner=await env.DB.prepare("SELECT id FROM users WHERE phone=? AND id<>?").bind(phone,auth.sub).first();
            return json({success:false,message:owner?"à¦à¦‡ à¦«à§‹à¦¨ à¦¨à¦®à§à¦¬à¦°à¦Ÿà¦¿ à¦…à¦¨à§à¦¯ à¦…à§à¦¯à¦¾à¦•à¦¾à¦‰à¦¨à§à¦Ÿà§‡ à¦¬à§à¦¯à¦¬à¦¹à§ƒà¦¤ à¦¹à¦šà§à¦›à§‡":"à¦«à§‹à¦¨ à¦¨à¦®à§à¦¬à¦°à§‡à¦° OTP à¦¯à¦¾à¦šà¦¾à¦‡ à¦•à¦°à§à¦¨"},409);
          }
        } else {
          await env.DB.prepare("UPDATE users SET name=? WHERE id=? AND role='buyer'").bind(name,auth.sub).run();
        }
        const user=await env.DB.prepare("SELECT id,name,email,phone,phone_verified,role FROM users WHERE id=? AND role='buyer'").bind(auth.sub).first();
        if (current.name!==user.name || current.phone!==user.phone) {
          // The current row is the authoritative Before snapshot; a previous
          // history entry may not exist for a buyer's first profile edit.
          const previous={name:current.name,email:current.email,phone:current.phone};
          const next={name:user.name,email:user.email,phone:user.phone};
          await env.DB.prepare("INSERT INTO account_profile_history(user_id,profile_role,event_type,before_json,after_json,actor_user_id,occurred_at) VALUES(?,'buyer','profile_updated',?,?,?,datetime('now'))")
            .bind(auth.sub,JSON.stringify(previous),JSON.stringify(next),auth.sub).run();
        }
        return json({success:true,message:"à¦ªà§à¦°à§‹à¦«à¦¾à¦‡à¦² à¦†à¦ªà¦¡à§‡à¦Ÿ à¦¹à§Ÿà§‡à¦›à§‡",user});
      }

      // BUYER: OWN SAVED DELIVERY ADDRESSES
      if (url.pathname === "/api/buyer/addresses" && ["GET","POST"].includes(request.method)) {
        const auth=await readAuthToken();
        if(!auth||auth.role!=="buyer") return json({success:false,message:"Buyer à¦²à¦—à¦‡à¦¨ à¦ªà§à¦°à§Ÿà§‹à¦œà¦¨"},401);
        if(request.method==="GET"){
          const rows=await env.DB.prepare("SELECT id,address_label,recipient_name,phone,address_line,area,city,postal_code,delivery_instructions,is_default,created_at,updated_at FROM buyer_addresses WHERE buyer_id=? ORDER BY is_default DESC,updated_at DESC,id DESC LIMIT 30").bind(auth.sub).all();
          return json({success:true,addresses:rows.results||[]});
        }
        const body=await readJson(request);
        const label=String(body.address_label||"à¦¬à¦¾à¦¡à¦¼à¦¿").trim();
        const recipient=String(body.recipient_name||"").trim();
        const phone=String(body.phone||"").trim();
        const line=String(body.address_line||"").trim();
        const area=String(body.area||"").trim();
        const city=String(body.city||"").trim();
        const postal=String(body.postal_code||"").trim();
        const instructions=String(body.delivery_instructions||"").trim();
        if(label.length>40||!recipient||recipient.length>100||!/^\+[1-9]\d{7,14}$/.test(phone)||!line||line.length>300||!area||area.length>120||!city||city.length>120||postal.length>20||instructions.length>300) return json({success:false,message:"à¦¨à¦¾à¦®, à¦¸à¦ à¦¿à¦• à¦«à§‹à¦¨ à¦“ à¦¸à¦®à§à¦ªà§‚à¦°à§à¦£ à¦ à¦¿à¦•à¦¾à¦¨à¦¾ à¦¦à¦¿à¦¨"},400);
        const count=await env.DB.prepare("SELECT COUNT(*) AS total FROM buyer_addresses WHERE buyer_id=?").bind(auth.sub).first();
        if(Number(count?.total||0)>=10) return json({success:false,message:"à¦¸à¦°à§à¦¬à§‹à¦šà§à¦š à§§à§¦à¦Ÿà¦¿ à¦ à¦¿à¦•à¦¾à¦¨à¦¾ à¦¸à¦‚à¦°à¦•à§à¦·à¦£ à¦•à¦°à¦¾ à¦¯à¦¾à¦¬à§‡"},409);
        const makeDefault=Boolean(body.is_default)||Number(count?.total||0)===0;
        if(makeDefault) await env.DB.prepare("UPDATE buyer_addresses SET is_default=0 WHERE buyer_id=?").bind(auth.sub).run();
        const address=await env.DB.prepare("INSERT INTO buyer_addresses(buyer_id,address_label,recipient_name,phone,address_line,area,city,postal_code,delivery_instructions,is_default,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,datetime('now')) RETURNING *").bind(auth.sub,label,recipient,phone,line,area,city,postal||null,instructions||null,makeDefault?1:0).first();
        return json({success:true,message:"à¦¡à§‡à¦²à¦¿à¦­à¦¾à¦°à¦¿ à¦ à¦¿à¦•à¦¾à¦¨à¦¾ à¦¸à¦‚à¦°à¦•à§à¦·à¦£ à¦¹à§Ÿà§‡à¦›à§‡",address},201);
      }

      const buyerAddressMatch=url.pathname.match(/^\/api\/buyer\/addresses\/(\d+)$/);
      if(buyerAddressMatch&&["PATCH","DELETE"].includes(request.method)){
        const auth=await readAuthToken();
        if(!auth||auth.role!=="buyer") return json({success:false,message:"Buyer à¦²à¦—à¦‡à¦¨ à¦ªà§à¦°à§Ÿà§‹à¦œà¦¨"},401);
        const addressId=Number(buyerAddressMatch[1]);
        const existing=await env.DB.prepare("SELECT * FROM buyer_addresses WHERE id=? AND buyer_id=?").bind(addressId,auth.sub).first();
        if(!existing) return json({success:false,message:"à¦ à¦¿à¦•à¦¾à¦¨à¦¾à¦Ÿà¦¿ à¦ªà¦¾à¦“à§Ÿà¦¾ à¦¯à¦¾à§Ÿà¦¨à¦¿"},404);
        if(request.method==="DELETE"){
          await env.DB.prepare("DELETE FROM buyer_addresses WHERE id=? AND buyer_id=?").bind(addressId,auth.sub).run();
          if(Number(existing.is_default)===1){
            const next=await env.DB.prepare("SELECT id FROM buyer_addresses WHERE buyer_id=? ORDER BY updated_at DESC,id DESC LIMIT 1").bind(auth.sub).first();
            if(next) await env.DB.prepare("UPDATE buyer_addresses SET is_default=1,updated_at=datetime('now') WHERE id=? AND buyer_id=?").bind(next.id,auth.sub).run();
          }
          return json({success:true,message:"à¦ à¦¿à¦•à¦¾à¦¨à¦¾ à¦®à§à¦›à§‡ à¦«à§‡à¦²à¦¾ à¦¹à§Ÿà§‡à¦›à§‡"});
        }
        const body=await readJson(request);
        const label=String(body.address_label||"à¦¬à¦¾à¦¡à¦¼à¦¿").trim(),recipient=String(body.recipient_name||"").trim(),phone=String(body.phone||"").trim(),line=String(body.address_line||"").trim(),area=String(body.area||"").trim(),city=String(body.city||"").trim(),postal=String(body.postal_code||"").trim(),instructions=String(body.delivery_instructions||"").trim();
        if(label.length>40||!recipient||recipient.length>100||!/^\+[1-9]\d{7,14}$/.test(phone)||!line||line.length>300||!area||area.length>120||!city||city.length>120||postal.length>20||instructions.length>300) return json({success:false,message:"à¦¨à¦¾à¦®, à¦¸à¦ à¦¿à¦• à¦«à§‹à¦¨ à¦“ à¦¸à¦®à§à¦ªà§‚à¦°à§à¦£ à¦ à¦¿à¦•à¦¾à¦¨à¦¾ à¦¦à¦¿à¦¨"},400);
        const makeDefault=Boolean(body.is_default);
        if(makeDefault) await env.DB.prepare("UPDATE buyer_addresses SET is_default=0 WHERE buyer_id=?").bind(auth.sub).run();
        const updated=await env.DB.prepare("UPDATE buyer_addresses SET address_label=?,recipient_name=?,phone=?,address_line=?,area=?,city=?,postal_code=?,delivery_instructions=?,is_default=?,updated_at=datetime('now') WHERE id=? AND buyer_id=? RETURNING *").bind(label,recipient,phone,line,area,city,postal||null,instructions||null,makeDefault?1:Number(existing.is_default),addressId,auth.sub).first();
        return json({success:true,message:"à¦ à¦¿à¦•à¦¾à¦¨à¦¾ à¦†à¦ªà¦¡à§‡à¦Ÿ à¦¹à§Ÿà§‡à¦›à§‡",address:updated});
      }

      if(url.pathname==="/api/buyer/addresses/default"&&request.method==="PATCH"){
        const auth=await readAuthToken();
        if(!auth||auth.role!=="buyer") return json({success:false,message:"Buyer à¦²à¦—à¦‡à¦¨ à¦ªà§à¦°à§Ÿà§‹à¦œà¦¨"},401);
        const body=await readJson(request),id=Number(body.id);
        if(!Number.isInteger(id)||id<1) return json({success:false,message:"à¦¸à¦ à¦¿à¦• à¦ à¦¿à¦•à¦¾à¦¨à¦¾ à¦¨à¦¿à¦°à§à¦¬à¦¾à¦šà¦¨ à¦•à¦°à§à¦¨"},400);
        const owned=await env.DB.prepare("SELECT id FROM buyer_addresses WHERE id=? AND buyer_id=?").bind(id,auth.sub).first();
        if(!owned) return json({success:false,message:"à¦ à¦¿à¦•à¦¾à¦¨à¦¾à¦Ÿà¦¿ à¦ªà¦¾à¦“à§Ÿà¦¾ à¦¯à¦¾à§Ÿà¦¨à¦¿"},404);
        await env.DB.prepare("UPDATE buyer_addresses SET is_default=0 WHERE buyer_id=?").bind(auth.sub).run();
        const selected=await env.DB.prepare("UPDATE buyer_addresses SET is_default=1,updated_at=datetime('now') WHERE id=? AND buyer_id=? RETURNING *").bind(id,auth.sub).first();
        return json({success:true,address:selected});
      }

      // GET MY ORDERS - BUYER
      if (url.pathname === "/api/my-orders" && request.method === "GET") {
        try {
          const authUser = await readAuthToken();

          if (!authUser || authUser.role !== "buyer") {
            return json({
              success: false,
              message: "à¦…à¦¨à§à¦—à§à¦°à¦¹ à¦•à¦°à§‡ Buyer à¦…à§à¦¯à¦¾à¦•à¦¾à¦‰à¦¨à§à¦Ÿà§‡ à¦²à¦—à¦‡à¦¨ à¦•à¦°à§à¦¨"
            }, 401);
          }

          const orders = await env.DB.prepare(`
            SELECT
              o.id,
              o.total_amount,
              o.delivery_address,
              o.phone,
              o.payment_method,
              o.payment_status,
              o.order_status,
              o.created_at,
              buyer.name AS buyer_name,
              buyer.email AS buyer_email,
              buyer.phone AS buyer_phone,
              rider.name AS rider_name,
              rider.phone AS rider_phone,
              CASE WHEN rider.id IS NULL THEN 0 ELSE 1 END AS rider_assigned
            FROM orders o
            JOIN users buyer ON buyer.id = o.buyer_id
            LEFT JOIN users rider
              ON rider.id = o.delivery_man_id
             AND rider.role = 'delivery_man'
            WHERE o.buyer_id = ?
            ORDER BY o.created_at DESC
            LIMIT 100
          `).bind(authUser.sub).all();

          const result = [];

          for (const order of orders.results || []) {
            const items = await env.DB.prepare(`
              SELECT
                oi.product_id,
                p.name AS product_name,
                p.image_url,
                oi.quantity,
                oi.unit_price
              FROM order_items oi
              LEFT JOIN products p ON p.id = oi.product_id
              WHERE oi.order_id = ?
            `).bind(order.id).all();

            result.push({
              ...order,
              items: items.results || []
            });
          }

          return json({
            success: true,
            count: result.length,
            profile: {
              id: Number(authUser.sub),
              name: result[0]?.buyer_name || null,
              email: result[0]?.buyer_email || null,
              phone: result[0]?.buyer_phone || null,
              latest_delivery_address: result[0]?.delivery_address || null
            },
            orders: result
          });

        } catch (error) {
          return json({
            success: false,
            message: "à¦…à¦°à§à¦¡à¦¾à¦° à¦²à§‹à¦¡ à¦•à¦°à¦¤à§‡ à¦¸à¦®à¦¸à§à¦¯à¦¾ à¦¹à¦¯à¦¼à§‡à¦›à§‡"
          }, 500);
        }
      }

      const recordWorkforceEvent=async event=>{
  await env.DB.prepare("INSERT INTO workforce_audit_events(actor_type,actor_id,actor_label,subject_type,subject_id,subject_label,subject_role,action,before_json,after_json,metadata_json) VALUES(?,?,?,?,?,?,?,?,?,?,?)").bind(
    event.actor_type,event.actor_id,event.actor_label,event.subject_type,event.subject_id,event.subject_label,event.subject_role||null,event.action,event.before_json||null,event.after_json||null,event.metadata_json||null
  ).run();
};
const getAdminHistoryLabel=async userId=>{
  const row=await env.DB.prepare("SELECT admin_type,created_at FROM admin_access WHERE user_id=?").bind(Number(userId)).first();
  if(!row)return "Admin";
  if(row.admin_type==="super_admin")return "Super Admin";
  const n=await env.DB.prepare("SELECT COUNT(*) AS total FROM admin_access WHERE admin_type='additional_admin' AND (created_at<? OR (created_at=? AND user_id<=?))").bind(row.created_at,row.created_at,Number(userId)).first();
  return "Additional Admin "+Math.max(1,Number(n?.total||1));
};
const getWorkforceActor=async auth=>{
  if(auth.role==="staff"){
    const row=await env.DB.prepare("SELECT full_name,job_role FROM staff_accounts WHERE id=?").bind(Number(auth.sub)).first();
    return {actor_type:"staff",actor_id:Number(auth.sub),actor_label:row?.full_name||"Staff",actor_role:row?.job_role||"staff"};
  }
  const admin=await getAdminAccess(auth.sub);
  return {actor_type:"admin",actor_id:Number(auth.sub),actor_label:await getAdminHistoryLabel(auth.sub),actor_role:admin?.admin_type||"admin"};
};
// USER LOGIN API

      if (url.pathname === "/api/auth/login" && request.method === "POST") {
        try {
          const body = await readJson(request);

          const identifier = String(body.identifier || "")
            .trim()
            .toLowerCase();

          const fullName = String(body.full_name || "").trim();
          const password = String(body.password || "");

          if (!identifier || !password) {
            return json({
              success: false,
              message: "à¦‡à¦®à§‡à¦‡à¦² à¦…à¦¥à¦¬à¦¾ Admin à¦¹à¦²à§‡ Username à¦à¦¬à¦‚ à¦ªà¦¾à¦¸à¦“à¦¯à¦¼à¦¾à¦°à§à¦¡ à¦¦à¦¿à¦¨"
            }, 400);
          }

          // Expire stale throttle records and apply durable identifier + IP limits.
          await env.DB.prepare(
            "DELETE FROM auth_login_attempts WHERE updated_at < datetime('now','-1 day')"
          ).run();
          const clientIp = request.headers.get("CF-Connecting-IP") || "missing-ip";
          const identifierRateKey = await makeLoginRateKey("identifier", identifier);
          const ipRateKey = await makeLoginRateKey("ip", clientIp);
          const identifierBlocked = await recordLoginAttempt(identifierRateKey, 8);
          const ipBlocked = await recordLoginAttempt(ipRateKey, 40);
          if (identifierBlocked || ipBlocked) {
            return json({
              success: false,
              message: "à¦…à¦¨à§‡à¦•à¦¬à¦¾à¦° à¦²à¦—à¦‡à¦¨ à¦šà§‡à¦·à§à¦Ÿà¦¾ à¦•à¦°à¦¾ à¦¹à¦¯à¦¼à§‡à¦›à§‡à¥¤ à§§à§« à¦®à¦¿à¦¨à¦¿à¦Ÿ à¦ªà¦°à§‡ à¦†à¦¬à¦¾à¦° à¦šà§‡à¦·à§à¦Ÿà¦¾ à¦•à¦°à§à¦¨à¥¤"
            }, 429);
          }

          const staff = await env.DB.prepare("SELECT id,full_name,username,email,password_hash,job_role,account_status FROM staff_accounts WHERE lower(email)=? OR lower(username)=? LIMIT 1").bind(identifier,identifier).first();
          if(staff){
            if(staff.account_status!=="active"||!(await verifyPassword(password,staff.password_hash))) return json({success:false,message:"Username/Email à¦…à¦¥à¦¬à¦¾ Password à¦¸à¦ à¦¿à¦• à¦¨à¦¯à¦¼"},401);
            const normalizeName=value=>String(value||"").trim().toLowerCase().replace(/\s+/g," ");
            if(fullName&&normalizeName(fullName)!==normalizeName(staff.full_name))return json({success:false,message:"à¦ªà§‚à¦°à§à¦£ à¦¨à¦¾à¦® à¦“ à¦…à§à¦¯à¦¾à¦•à¦¾à¦‰à¦¨à§à¦Ÿà§‡à¦° à¦¤à¦¥à§à¦¯ à¦®à¦¿à¦²à¦›à§‡ à¦¨à¦¾"},401);
            await env.DB.batch([env.DB.prepare("DELETE FROM auth_login_attempts WHERE key_hash=?").bind(identifierRateKey),env.DB.prepare("DELETE FROM auth_login_attempts WHERE key_hash=?").bind(ipRateKey)]);
            const labels={sales_manager:"Sales Manager",sales_supervisor:"Sales Supervisor",hr_assistant:"HR Assistant",marketing_assistant:"Marketing Assistant",general_assistant:"General Assistant",customer_support_assistant:"Customer Support Assistant",accounts_assistant:"Accounts Assistant",inventory_assistant:"Inventory Assistant",manager:"Manager",assistant_manager:"Assistant Manager",marketing_manager:"Marketing Manager",assistant_marketing_manager:"Assistant Marketing Manager",hr_manager:"HR Manager",operations_manager:"Operations Manager",staff:"Staff",staff_supervisor:"Staff Supervisor",transport_manager:"Transport Manager"};
            const safeStaff={id:staff.id,name:staff.full_name,username:staff.username,email:staff.email,role:"staff",staff_role:staff.job_role,staff_role_label:labels[staff.job_role]||staff.job_role,account_status:staff.account_status};
            const token=await createStaffAuthToken(staff);
  await recordWorkforceEvent({actor_type:"staff",actor_id:Number(staff.id),actor_label:staff.full_name,subject_type:"staff",subject_id:Number(staff.id),subject_label:staff.full_name,subject_role:staff.job_role,action:"login",metadata_json:JSON.stringify({source:"auth/login"})});
            return json({success:true,message:"à¦²à¦—à¦‡à¦¨ à¦¸à¦«à¦² à¦¹à¦¯à¦¼à§‡à¦›à§‡",token,user:safeStaff});
          }
          const user = await env.DB.prepare(`
            SELECT u.id,u.name,u.email,u.phone,u.password_hash,u.role,u.account_status,aa.username
            FROM users u
            LEFT JOIN admin_accounts aa ON aa.user_id=u.id
            WHERE lower(u.email)=?
               OR CAST(u.id AS TEXT)=?
               OR (u.role='admin' AND lower(aa.username)=?)
            LIMIT 1
          `).bind(identifier,identifier,identifier).first();

          if (
            !user ||
            !["buyer", "vendor", "admin", "delivery_man"].includes(user.role) ||
            !(await verifyPassword(password, user.password_hash))
          ) {
            return json({
              success: false,
              message: "à¦‡à¦®à§‡à¦‡à¦² à¦…à¦¥à¦¬à¦¾ Admin Username à¦à¦¬à¦‚ à¦ªà¦¾à¦¸à¦“à¦¯à¦¼à¦¾à¦°à§à¦¡ à¦¸à¦ à¦¿à¦• à¦¨à¦¯à¦¼"
            }, 401);
          }

          if (fullName) {
            const normalizeName = value => String(value || "").trim().toLowerCase().replace(/\s+/g," ");
            if (normalizeName(fullName) !== normalizeName(user.name)) {
              return json({success:false,message:"à¦ªà§‚à¦°à§à¦£ à¦¨à¦¾à¦® à¦“ à¦…à§à¦¯à¦¾à¦•à¦¾à¦‰à¦¨à§à¦Ÿà§‡à¦° à¦¤à¦¥à§à¦¯ à¦®à¦¿à¦²à¦›à§‡ à¦¨à¦¾"},401);
            }
          }

          if (user.account_status !== "active") {
            return json({success:false,message:"à¦à¦‡ à¦…à§à¦¯à¦¾à¦•à¦¾à¦‰à¦¨à§à¦Ÿà¦Ÿà¦¿ à¦¨à¦¿à¦·à§à¦•à§à¦°à¦¿à¦¯à¦¼ à¦…à¦¥à¦¬à¦¾ à¦†à¦°à§à¦•à¦¾à¦‡à¦­ à¦•à¦°à¦¾ à¦¹à¦¯à¦¼à§‡à¦›à§‡"},403);
          }

          // A successful login clears both identifier and IP buckets.
          // Keep the IP bucket independent during failures, but do not penalize a
          // shared network after a valid credential has authenticated successfully.
          await env.DB.batch([
            env.DB.prepare("DELETE FROM auth_login_attempts WHERE key_hash = ?").bind(identifierRateKey),
            env.DB.prepare("DELETE FROM auth_login_attempts WHERE key_hash = ?").bind(ipRateKey)
          ]);

          let approvalStatus = null;

          if (user.role === "vendor") {
            const profile = await env.DB.prepare(`
              SELECT approval_status
              FROM vendor_profiles
              WHERE user_id = ?
            `).bind(user.id).first();

            approvalStatus = profile?.approval_status || "pending";
          }

          const safeUser = {
            id: user.id,
            name: user.name,
            email: user.email,
            phone: user.phone,
            username: user.username||null,
            role: user.role,
            account_status: user.account_status
          };
          if(user.role==="admin"){
            const adminAccess=await getAdminAccess(user.id);
            if(!adminAccess || Number(adminAccess.is_active)!==1 || !isKnownAdminType(adminAccess.admin_type)) return json({success:false,message:"Admin access à¦¨à¦¿à¦·à§à¦•à§à¦°à¦¿à¦¯à¦¼ à¦…à¦¥à¦¬à¦¾ Admin à¦§à¦°à¦¨ à¦¬à§ˆà¦§ à¦¨à¦¯à¦¼"},403);
            safeUser.admin_type=adminAccess.admin_type;
            try{safeUser.permissions=JSON.parse(adminAccess.permissions_json||"[]");if(!Array.isArray(safeUser.permissions))safeUser.permissions=[];}
            catch(_){safeUser.permissions=[];}
          }

          const token = await createAuthToken(safeUser);
  if(user.role==="admin"){
    const label=await getAdminHistoryLabel(user.id);
    await recordWorkforceEvent({actor_type:"admin",actor_id:Number(user.id),actor_label:label,subject_type:"admin",subject_id:Number(user.id),subject_label:label,subject_role:safeUser.admin_type||"admin",action:"login",metadata_json:JSON.stringify({source:"auth/login"})});
  }

          return json({
            success: true,
            message: "à¦²à¦—à¦‡à¦¨ à¦¸à¦«à¦² à¦¹à¦¯à¦¼à§‡à¦›à§‡",
            token,
            user: safeUser,
            vendor_approval_status: approvalStatus
          });

        } catch (error) {
          console.error("AUTH_LOGIN_ERROR", {
            name: error?.name || "Error",
            message: String(error?.message || "Unknown error")
          });
          const bodyFailure = bodyErrorResponse(error);
          if (bodyFailure) return bodyFailure;
          return json({ success:false, message:"à¦²à¦—à¦‡à¦¨ à¦•à¦°à¦¤à§‡ à¦¸à¦®à¦¸à§à¦¯à¦¾ à¦¹à¦¯à¦¼à§‡à¦›à§‡" },500);
        }
      }

      // CURRENT USER API

      if (url.pathname === "/api/auth/me" && request.method === "GET") {
        try {
          const auth = await readAuthToken();

          if (!auth) {
            return json({
              success: false,
              message: "à¦²à¦—à¦‡à¦¨ à¦•à¦°à§à¦¨ à¦…à¦¥à¦¬à¦¾ à¦†à¦¬à¦¾à¦° à¦²à¦—à¦‡à¦¨ à¦•à¦°à§à¦¨"
            }, 401);
          }

          if(auth.role==="staff"){
            const staff=await env.DB.prepare("SELECT id,full_name,username,email,mobile_number,job_role,account_status FROM staff_accounts WHERE id=? AND account_status='active' LIMIT 1").bind(auth.sub).first();
            if(!staff)return json({success:false,message:"à¦•à¦°à§à¦®à§€ à¦…à§à¦¯à¦¾à¦•à¦¾à¦‰à¦¨à§à¦Ÿ à¦ªà¦¾à¦“à¦¯à¦¼à¦¾ à¦¯à¦¾à¦¯à¦¼à¦¨à¦¿"},401);
            const labels={sales_manager:"Sales Manager",sales_supervisor:"Sales Supervisor",hr_assistant:"HR Assistant",marketing_assistant:"Marketing Assistant",general_assistant:"General Assistant",customer_support_assistant:"Customer Support Assistant",accounts_assistant:"Accounts Assistant",inventory_assistant:"Inventory Assistant",manager:"Manager",assistant_manager:"Assistant Manager",marketing_manager:"Marketing Manager",assistant_marketing_manager:"Assistant Marketing Manager",hr_manager:"HR Manager",operations_manager:"Operations Manager",staff:"Staff",staff_supervisor:"Staff Supervisor",transport_manager:"Transport Manager"};
            return json({success:true,user:{id:staff.id,name:staff.full_name,username:staff.username,email:staff.email,role:"staff",staff_role:staff.job_role,staff_role_label:labels[staff.job_role]||staff.job_role,account_status:staff.account_status}});
          }
          const user = await env.DB.prepare(`
            SELECT id, name, email, phone, role, account_status
            FROM users
            WHERE id = ?
            LIMIT 1
          `).bind(auth.sub).first();

          if (!user || user.role !== auth.role) {
            return json({
              success: false,
              message: "à¦…à§à¦¯à¦¾à¦•à¦¾à¦‰à¦¨à§à¦Ÿ à¦ªà¦¾à¦“à¦¯à¦¼à¦¾ à¦¯à¦¾à¦¯à¦¼à¦¨à¦¿"
            }, 401);
          }

          let vendorProfile = null;

          if (user.role === "vendor") {
            vendorProfile = await env.DB.prepare(`
              SELECT shop_name, approval_status
              FROM vendor_profiles
              WHERE user_id = ?
              LIMIT 1
            `).bind(user.id).first();
          }

          let adminProfile=null;
          if(user.role==="admin"){
            adminProfile=await getAdminAccess(user.id);
            if(!adminProfile || Number(adminProfile.is_active)!==1 || !isKnownAdminType(adminProfile.admin_type)) return json({success:false,message:"Admin access à¦¨à¦¿à¦·à§à¦•à§à¦°à¦¿à¦¯à¦¼ à¦…à¦¥à¦¬à¦¾ Admin à¦§à¦°à¦¨ à¦¬à§ˆà¦§ à¦¨à¦¯à¦¼"},403);
            user.admin_type=adminProfile.admin_type;
            try{user.permissions=JSON.parse(adminProfile.permissions_json||"[]");if(!Array.isArray(user.permissions))user.permissions=[];}
            catch(_){user.permissions=[];}
            if(adminProfile.admin_type==="additional_admin"){
              const order=await env.DB.prepare(`
                SELECT COUNT(*) AS admin_number
                FROM admin_access candidate
                JOIN admin_access current ON current.user_id=?
                WHERE candidate.admin_type='additional_admin'
                  AND (candidate.created_at<current.created_at
                    OR (candidate.created_at=current.created_at AND candidate.user_id<=current.user_id))
              `).bind(user.id).first();
              user.admin_number=Math.max(1,Number(order?.admin_number||1));
            }
          }

          return json({
            success: true,
            user,
            vendor: vendorProfile
          });

        } catch (error) {
          return json({
            success: false,
            message: "à¦…à§à¦¯à¦¾à¦•à¦¾à¦‰à¦¨à§à¦Ÿ à¦¯à¦¾à¦šà¦¾à¦‡ à¦•à¦°à¦¤à§‡ à¦¸à¦®à¦¸à§à¦¯à¦¾ à¦¹à¦¯à¦¼à§‡à¦›à§‡"
          }, 500);
        }
      }


      // HOME
      if (url.pathname === "/") {
        return json({
          success: true,
          message: "Welcome to OnlineBazar API",
          status: "Backend is running"
        });
      }

      // HEALTH CHECK
      if (url.pathname === "/api/health") {
        return json({
          success: true,
          service: "OnlineBazar Backend",
          status: "OK"
        });
      }

      // DATABASE TEST
      if (url.pathname === "/api/db-test") {
        const result = await env.DB.prepare(
          "SELECT 1 AS db_connected"
        ).first();

        return json({
          success: true,
          database: "connected",
          result
        });
      }

      // GET APPROVED PRODUCTS
      if (
        url.pathname === "/api/products" &&
        request.method === "GET"
      ) {
        const category = url.searchParams.get("category");
        const sort = url.searchParams.get("sort") || "newest";
        let result;
        if(sort==="bestselling"){
          const sql=`
            SELECT p.*,v.shop_name,COALESCE(SUM(CASE WHEN o.order_status!='cancelled' AND LOWER(o.payment_status)='paid' THEN oi.quantity ELSE 0 END),0) AS units_sold
            FROM products p
            JOIN vendor_profiles v ON v.user_id=p.vendor_id AND v.approval_status='approved'
            JOIN users vendor ON vendor.id=p.vendor_id AND vendor.role='vendor'
            LEFT JOIN order_items oi ON oi.product_id=p.id
            LEFT JOIN orders o ON o.id=oi.order_id
            WHERE p.status='approved' AND p.stock>0
              AND (? IS NULL OR p.category=?)
            GROUP BY p.id
            ORDER BY units_sold DESC,p.id DESC
            LIMIT 100
          `;
          result=await env.DB.prepare(sql).bind(category,category).all();
        }else if(category){
          result=await env.DB.prepare(`
            SELECT p.*,v.shop_name FROM products p
            JOIN vendor_profiles v ON v.user_id=p.vendor_id AND v.approval_status='approved'
            JOIN users vendor ON vendor.id=p.vendor_id AND vendor.role='vendor'
            WHERE p.status='approved' AND p.stock>0 AND p.category=?
            ORDER BY id DESC LIMIT 100
          `).bind(category).all();
        }else{
          result=await env.DB.prepare(`
            SELECT p.*,v.shop_name FROM products p
            JOIN vendor_profiles v ON v.user_id=p.vendor_id AND v.approval_status='approved'
            JOIN users vendor ON vendor.id=p.vendor_id AND vendor.role='vendor'
            WHERE p.status='approved' AND p.stock>0
            ORDER BY p.id DESC LIMIT 100
          `).all();
        }

        return json({
          success: true,
          products: result.results
        });
      }

      // GET SINGLE APPROVED PRODUCT
      const productMatch = url.pathname.match(
        /^\/api\/products\/(\d+)$/
      );

      if (productMatch && request.method === "GET") {
        const product = await env.DB.prepare(`
          SELECT p.*,v.shop_name
          FROM products p
          JOIN vendor_profiles v ON v.user_id=p.vendor_id AND v.approval_status='approved'
          JOIN users vendor ON vendor.id=p.vendor_id AND vendor.role='vendor'
          WHERE p.id = ? AND p.status = 'approved'
        `).bind(Number(productMatch[1])).first();

        if (!product) {
          return json({
            success: false,
            message: "Product not found"
          }, 404);
        }

        return json({
          success: true,
          product
        });
      }

      // ADD PRODUCT - ADMIN ONLY
      if (
        url.pathname === "/api/products" &&
        request.method === "POST"
      ) {
        if (!(await isAdmin())) {
          return json({
            success: false,
            message: "Unauthorized"
          }, 401);
        }

        const body = await readJson(request);

        const vendorId = Number(body.vendor_id);
        const name = String(body.name || "").trim();
        const price = Number(body.price);
        const stock = Number(body.stock ?? 0);

        if (
          !Number.isInteger(vendorId) ||
          vendorId <= 0 ||
          !name ||
          !Number.isFinite(price) ||
          price <= 0 ||
          !Number.isInteger(stock) ||
          stock < 0
        ) {
          return json({
            success: false,
            message: "Valid vendor_id, name, price and stock are required"
          }, 400);
        }

        // Vendor must exist and be approved
        const vendor = await env.DB.prepare(`
          SELECT u.id
          FROM users u
          JOIN vendor_profiles v ON v.user_id = u.id
          WHERE u.id = ?
            AND u.role = 'vendor'
            AND v.approval_status = 'approved'
        `).bind(vendorId).first();

        if (!vendor) {
          return json({
            success: false,
            message: "Approved vendor not found"
          }, 400);
        }

        const result = await env.DB.prepare(`
          INSERT INTO products
          (vendor_id, name, description, price, stock,
           image_url, category, status)
          VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')
          RETURNING *
        `).bind(
          vendorId,
          name,
          String(body.description || ""),
          price,
          stock,
          String(body.image_url || ""),
          String(body.category || "General")
        ).first();

        return json({
          success: true,
          message: "Product submitted for admin approval",
          product: result
        }, 201);
      }

      // ADMIN: PRODUCT OPERATIONS DIRECTORY â€” searchable, paginated and backed by live product/order data.
      if (url.pathname === "/api/admin/products" && request.method === "GET") {
        if (!(await isAdmin())) return json({success:false,message:"Unauthorized"},401);
        const status = url.searchParams.get("status") || "pending";
        if (!["all","pending","approved","rejected"].includes(status)) return json({success:false,message:"Invalid product status"},400);
        const page = Math.max(1,Math.min(100000,Number.parseInt(url.searchParams.get("page")||"1",10)||1));
        const limit = Math.max(10,Math.min(100,Number.parseInt(url.searchParams.get("limit")||"25",10)||25));
        const offset = (page-1)*limit;
        const q = String(url.searchParams.get("q")||"").trim().slice(0,120);
        const category = String(url.searchParams.get("category")||"").trim().slice(0,100);
        const vendorId = Number(url.searchParams.get("vendor_id")||0);
        const stockFilter = url.searchParams.get("stock")||"all";
        if (!["all","low","out","in"].includes(stockFilter)) return json({success:false,message:"Invalid stock filter"},400);
        const where = [];
        const binds = [];
        if (status !== "all") { where.push("p.status=?"); binds.push(status); }
        if (q) { where.push("(p.name LIKE ? OR CAST(p.id AS TEXT)=? OR u.name LIKE ? OR COALESCE(v.shop_name,'') LIKE ? OR COALESCE(p.category,'') LIKE ?)"); const like="%"+q+"%"; binds.push(like,q,like,like,like); }
        if (category) { where.push("COALESCE(p.category,'')=?"); binds.push(category); }
        if (Number.isInteger(vendorId)&&vendorId>0) { where.push("p.vendor_id=?"); binds.push(vendorId); }
        if (stockFilter==="low") where.push("p.stock BETWEEN 1 AND 5");
        if (stockFilter==="out") where.push("p.stock<=0");
        if (stockFilter==="in") where.push("p.stock>0");
        const whereSql=where.length?"WHERE "+where.join(" AND "):"";
        const countRow=await env.DB.prepare(`SELECT COUNT(*) AS total FROM products p JOIN users u ON u.id=p.vendor_id LEFT JOIN vendor_profiles v ON v.user_id=u.id ${whereSql}`).bind(...binds).first();
        const rows=await env.DB.prepare(`
          SELECT p.*,u.name AS vendor_name,v.shop_name,
            COALESCE((SELECT SUM(oi.quantity) FROM order_items oi JOIN orders o ON o.id=oi.order_id WHERE oi.product_id=p.id AND o.order_status='delivered'),0) AS units_sold,
            COALESCE((SELECT COUNT(DISTINCT oi.order_id) FROM order_items oi JOIN orders o ON o.id=oi.order_id WHERE oi.product_id=p.id AND o.order_status='delivered'),0) AS order_count,
            COALESCE((SELECT ROUND(SUM(oi.quantity*oi.unit_price),2) FROM order_items oi JOIN orders o ON o.id=oi.order_id WHERE oi.product_id=p.id AND o.order_status='delivered'),0) AS gross_sales
          FROM products p JOIN users u ON u.id=p.vendor_id LEFT JOIN vendor_profiles v ON v.user_id=u.id
          ${whereSql} ORDER BY p.id DESC LIMIT ? OFFSET ?
        `).bind(...binds,limit,offset).all();
        const summary=await env.DB.prepare(`
          SELECT COUNT(*) AS total_products,SUM(CASE WHEN status='pending' THEN 1 ELSE 0 END) AS pending,
            SUM(CASE WHEN status='approved' THEN 1 ELSE 0 END) AS approved,
            SUM(CASE WHEN status='rejected' THEN 1 ELSE 0 END) AS rejected,
            SUM(CASE WHEN stock<=0 THEN 1 ELSE 0 END) AS out_of_stock,
            SUM(CASE WHEN stock BETWEEN 1 AND 5 THEN 1 ELSE 0 END) AS low_stock,COALESCE(SUM(stock),0) AS units_in_stock
          FROM products
        `).first();
        const sales=await env.DB.prepare(`
          SELECT COALESCE(SUM(oi.quantity),0) AS units_sold,COALESCE(ROUND(SUM(oi.quantity*oi.unit_price),2),0) AS gross_sales
          FROM order_items oi JOIN orders o ON o.id=oi.order_id WHERE o.order_status='delivered'
        `).first();
        const categories=await env.DB.prepare("SELECT DISTINCT category FROM products WHERE category IS NOT NULL AND TRIM(category)!='' ORDER BY category").all();
        return json({success:true,products:rows.results||[],pagination:{page,limit,total:Number(countRow?.total||0),pages:Math.ceil(Number(countRow?.total||0)/limit)},summary:{...summary,units_sold:Number(sales?.units_sold||0),gross_sales:Number(sales?.gross_sales||0)},categories:(categories.results||[]).map(x=>x.category)});
      }

      // ADMIN: UPDATE PRODUCT DETAILS / STOCK. Stock changes are recorded in the existing inventory ledger.
      const adminProductEditMatch=url.pathname.match(/^\/api\/admin\/products\/(\d+)$/);
      if(adminProductEditMatch&&request.method==="PATCH"){
        if(!(await isAdmin("products.manage"))) return json({success:false,message:"Product management permission required"},403);
        const productId=Number(adminProductEditMatch[1]);
        const body=await readJson(request);
        const current=await env.DB.prepare("SELECT * FROM products WHERE id=?").bind(productId).first();
        if(!current) return json({success:false,message:"Product not found"},404);
        const updates={};
        if(Object.prototype.hasOwnProperty.call(body,"name")){const value=String(body.name||"").trim();if(!value||value.length>200)return json({success:false,message:"Product name is required (maximum 200 characters)"},400);updates.name=value;}
        if(Object.prototype.hasOwnProperty.call(body,"description")){const value=String(body.description??"");if(value.length>10000)return json({success:false,message:"Description is too long"},400);updates.description=value;}
        if(Object.prototype.hasOwnProperty.call(body,"price")){const value=Number(body.price);if(!Number.isFinite(value)||value<=0)return json({success:false,message:"Price must be greater than zero"},400);updates.price=value;}
        if(Object.prototype.hasOwnProperty.call(body,"stock")){const value=Number(body.stock);if(!Number.isInteger(value)||value<0)return json({success:false,message:"Stock must be a non-negative whole number"},400);updates.stock=value;}
        if(Object.prototype.hasOwnProperty.call(body,"category")){const value=String(body.category??"").trim();if(value.length>100)return json({success:false,message:"Category is too long"},400);updates.category=value;}
        if(Object.prototype.hasOwnProperty.call(body,"image_url")){const value=String(body.image_url??"").trim();if(value.length>2000)return json({success:false,message:"Image URL is too long"},400);if(value&&!/^https?:\/\//i.test(value))return json({success:false,message:"Image URL must use HTTP or HTTPS"},400);updates.image_url=value;}
        const stockChanged=Object.prototype.hasOwnProperty.call(updates,"stock")&&Number(updates.stock)!==Number(current.stock);
        const reason=String(body.stock_reason||"").trim();
        if(stockChanged&&(reason.length<3||reason.length>300))return json({success:false,message:"Stock adjustment reason is required (3â€“300 characters)"},400);
        const keys=Object.keys(updates);
        if(!keys.length)return json({success:false,message:"No valid product changes were supplied"},400);
        const setSql=keys.map(key=>key+"=?").join(",");
        const updated=await env.DB.prepare("UPDATE products SET "+setSql+" WHERE id=? RETURNING *").bind(...keys.map(key=>updates[key]),productId).first();
        if(!updated)return json({success:false,message:"Product update failed"},409);
        if(stockChanged){
          const delta=Number(updated.stock)-Number(current.stock);
          await env.DB.prepare(`INSERT INTO vendor_inventory_movements(vendor_id,product_id,movement_type,quantity_delta,previous_stock,new_stock,reason) VALUES(?,?,?,?,?,?,?)`).bind(updated.vendor_id,productId,delta>0?"stock_in":delta<0?"stock_out":"adjustment",delta,Number(current.stock),Number(updated.stock),"Admin: "+reason).run();
        }
        return json({success:true,message:"Product updated",product:updated,stock_movement_recorded:stockChanged});
      }

      // ADMIN: PENDING DELIVERY KPI COUNT (all active delivery-stage orders)
      if (url.pathname === "/api/admin/orders/pending-delivery-count" && request.method === "GET") {
        if (!(await isAdmin())) {
          return json({ success: false, message: "Unauthorized" }, 401);
        }
        const summary = await env.DB.prepare(`
          SELECT COUNT(*) AS pending_delivery_count
          FROM orders
          WHERE order_status IN ('pending','confirmed','packed','shipped','picked_up','out_for_delivery')
        `).first();
        return json({
          success: true,
          pending_delivery_count: Number(summary?.pending_delivery_count || 0)
        });
      }

      // ADMIN: VIEW ALL ORDERS
      // ADMIN: VIEW ALL ORDERS
      if (
        url.pathname === "/api/admin/orders" &&
        request.method === "GET"
      ) {
        if (!(await isAdmin())) {
          return json({
            success: false,
            message: "Unauthorized"
          }, 401);
        }

        const scope = url.searchParams.get("scope");
        const result = scope === "pending"
          ? await env.DB.prepare(`
              SELECT o.*, u.name AS buyer_name,
              (SELECT e.reason FROM delivery_audit_events e
               WHERE e.order_id=o.id AND e.event_type='order_cancelled'
               ORDER BY e.occurred_at DESC,e.id DESC LIMIT 1) AS cancellation_reason,
              (SELECT actor.name FROM delivery_audit_events e
               LEFT JOIN users actor ON actor.id=e.actor_user_id
               WHERE e.order_id=o.id AND e.event_type='order_cancelled'
               ORDER BY e.occurred_at DESC,e.id DESC LIMIT 1) AS cancelled_by_name,
              (SELECT e.occurred_at FROM delivery_audit_events e
               WHERE e.order_id=o.id AND e.event_type='order_cancelled'
               ORDER BY e.occurred_at DESC,e.id DESC LIMIT 1) AS cancellation_recorded_at
              FROM orders o
              JOIN users u ON o.buyer_id = u.id
              WHERE o.order_status = 'pending'
              ORDER BY o.id DESC
              LIMIT 100
            `).all()
          : await env.DB.prepare(`
              SELECT o.*, u.name AS buyer_name,
              (SELECT e.reason FROM delivery_audit_events e
               WHERE e.order_id=o.id AND e.event_type='order_cancelled'
               ORDER BY e.occurred_at DESC,e.id DESC LIMIT 1) AS cancellation_reason,
              (SELECT actor.name FROM delivery_audit_events e
               LEFT JOIN users actor ON actor.id=e.actor_user_id
               WHERE e.order_id=o.id AND e.event_type='order_cancelled'
               ORDER BY e.occurred_at DESC,e.id DESC LIMIT 1) AS cancelled_by_name,
              (SELECT e.occurred_at FROM delivery_audit_events e
               WHERE e.order_id=o.id AND e.event_type='order_cancelled'
               ORDER BY e.occurred_at DESC,e.id DESC LIMIT 1) AS cancellation_recorded_at
              FROM orders o
              JOIN users u ON o.buyer_id = u.id
              ORDER BY o.id DESC
              LIMIT 100
            `).all();

        const orders = [];

        for (const order of result.results) {
          const items = await env.DB.prepare(`
            SELECT
              oi.product_id,
              p.name AS product_name,
              oi.quantity,
              oi.unit_price
            FROM order_items oi
            JOIN products p ON oi.product_id = p.id
            WHERE oi.order_id = ?
          `).bind(order.id).all();

          orders.push({
            ...order,
            items: items.results
          });
        }

        return json({
          success: true,
          orders
        });
      }

      // ADMIN: UPDATE ORDER STATUS
      const adminOrderMatch = url.pathname.match(
        /^\/api\/admin\/orders\/(\d+)\/status$/
      );

      if (adminOrderMatch && request.method === "PATCH") {
        if (!(await isAdmin())) {
          return json({
            success: false,
            message: "Unauthorized"
          }, 401);
        }

        const body = await readJson(request);
        const status = String(body.status || "");
        const cancellationReason = String(body.reason || "").trim();
        if (status === "cancelled" && !cancellationReason) {
          return json({success:false,message:"Cancellation reason is required"},400);
        }
        if (cancellationReason.length > 300) {
          return json({success:false,message:"Cancellation reason must be 300 characters or fewer"},400);
        }

        const allowedStatuses = [
          "pending",
          "confirmed",
          "packed",
          "shipped",
          "picked_up",
          "out_for_delivery",
          "delivered",
          "cancelled"
        ];

        if (!allowedStatuses.includes(status)) {
          return json({
            success: false,
            message: "Invalid order status"
          }, 400);
        }

        const orderId = Number(adminOrderMatch[1]);
        let result;

        if (status === "cancelled") {
          // Restore reserved stock exactly once, atomically with cancellation.
          // Paid orders require a separate refund workflow and cannot be cancelled here.
          const restoreKey = crypto.randomUUID();
          const current = await env.DB.prepare(
            "SELECT id,order_status,payment_status,stock_restored_at FROM orders WHERE id=?"
          ).bind(orderId).first();
          if (!current) return json({success:false,message:"Order not found"},404);
          if (current.order_status === "cancelled") {
            return json({success:true,message:"Order was already cancelled; stock was not restored twice",order:current,already_cancelled:true});
          }
          if (["shipped","picked_up","out_for_delivery","delivered"].includes(current.order_status) || String(current.payment_status).toLowerCase() === "paid") {
            return json({success:false,message:"Shipped, in-delivery, delivered or paid orders require a separate return/refund workflow"},409);
          }

          const items = await env.DB.prepare(
            "SELECT product_id,SUM(quantity) AS quantity FROM order_items WHERE order_id=? GROUP BY product_id"
          ).bind(orderId).all();
          if (!items.results || items.results.length === 0) {
            return json({success:false,message:"Order has no items; cancellation was not applied"},409);
          }

          const statements = [
            env.DB.prepare(`
              UPDATE orders
              SET order_status='cancelled', cancelled_at=CURRENT_TIMESTAMP, stock_restored_at=?
              WHERE id=? AND order_status NOT IN ('cancelled','delivered')
                AND LOWER(payment_status)!='paid' AND stock_restored_at IS NULL
              RETURNING id
            `).bind(restoreKey,orderId)
          ];
          for (const item of items.results) {
            statements.push(env.DB.prepare(`
              UPDATE products
              SET stock=stock+?
              WHERE id=? AND EXISTS (
                SELECT 1 FROM orders
                WHERE id=? AND order_status='cancelled' AND stock_restored_at=?
              )
            `).bind(Number(item.quantity),Number(item.product_id),orderId,restoreKey));
          }
          await env.DB.batch(statements);
          result = await env.DB.prepare("SELECT * FROM orders WHERE id=?").bind(orderId).first();
          if (!result || result.order_status !== "cancelled" || result.stock_restored_at !== restoreKey) {
            return json({success:false,message:"Order cancellation was not applied; no stock was restored"},409);
          }
          const cancellationActor=await readAuthToken();
          await env.DB.prepare(`
            INSERT INTO delivery_audit_events
              (order_id,delivery_man_id,actor_user_id,actor_role,event_type,previous_value,new_value,reason,details_json)
            VALUES(?,?,?,'admin','order_cancelled',?,'cancelled',?,?)
          `).bind(orderId,result.delivery_man_id||null,cancellationActor?.sub||null,current.order_status,cancellationReason,JSON.stringify({stock_restored:true})).run();
        } else {
          // Enforce the operational lifecycle; Admin cannot skip delivery stages
          // or move an order backwards. Delivery accounts own the later transitions.
          const current = await env.DB.prepare(
            "SELECT id,order_status FROM orders WHERE id=?"
          ).bind(orderId).first();
          if (!current) return json({success:false,message:"Order not found"},404);
          const adminTransitions = {
            pending: ["confirmed"],
            confirmed: ["packed"],
            packed: ["shipped"]
          };
          if (!(adminTransitions[current.order_status] || []).includes(status)) {
            return json({success:false,message:"Order status transition is not allowed"},409);
          }
          result = await env.DB.prepare(`
            UPDATE orders
            SET order_status = ?
            WHERE id = ? AND order_status = ?
            RETURNING *
          `).bind(status,orderId,current.order_status).first();
          if (!result) {
            return json({success:false,message:"Order not found or already cancelled"},404);
          }
        }

        return json({
          success: true,
          message: status === "cancelled" ? "Order cancelled and stock restored" : "Order status updated",
          order: result
        });
      }

      // ADMIN: APPROVE OR REJECT PRODUCT
      const moderationMatch = url.pathname.match(
        /^\/api\/admin\/products\/(\d+)\/status$/
      );

      if (moderationMatch && request.method === "PATCH") {
        if (!(await isAdmin())) {
          return json({
            success: false,
            message: "Unauthorized"
          }, 401);
        }

        const body = await readJson(request);
        const status = String(body.status || "");

        if (!["approved", "rejected", "pending"].includes(status)) {
          return json({
            success: false,
            message: "Status must be approved, rejected or pending"
          }, 400);
        }

        const productId=Number(moderationMatch[1]);
        const result = await env.DB.prepare(`
          UPDATE products
          SET status = ?
          WHERE id = ?
            AND (
              ? != 'approved' OR EXISTS (
                SELECT 1 FROM vendor_profiles v
                JOIN users vendor ON vendor.id=v.user_id AND vendor.role='vendor'
                WHERE v.user_id=products.vendor_id AND v.approval_status='approved'
              )
            )
          RETURNING *
        `).bind(status,productId,status).first();

        if (!result) {
          const exists=await env.DB.prepare("SELECT id FROM products WHERE id=?").bind(productId).first();
          if(!exists) return json({success:false,message:"Product not found"},404);
          return json({success:false,message:"Only products from an approved vendor can be approved"},409);
        }

        return json({
          success: true,
          message: "Product status updated",
          product: result
        });
      }
      // Dedicated 90-second OTP for passwordless Buyer checkout; signup OTP is unaffected.
      if (url.pathname === "/api/checkout/otp/request" && request.method === "POST") {
        const body = await readJson(request);
        const phone = String(body.phone || "").trim();
        if (!/^\+[1-9]\d{7,14}$/.test(phone)) return json({success:false,message:"à¦«à§‹à¦¨ à¦¨à¦®à§à¦¬à¦° E.164 à¦«à¦°à¦®à§à¦¯à¦¾à¦Ÿà§‡ à¦¦à¦¿à¦¨, à¦¯à§‡à¦®à¦¨ +8801XXXXXXXXX"},400);
        const existing = await env.DB.prepare("SELECT id,role FROM users WHERE phone=?").bind(phone).first();
        if (existing && existing.role !== "buyer") return json({success:false,message:"à¦à¦‡ à¦«à§‹à¦¨ à¦¨à¦®à§à¦¬à¦°à¦Ÿà¦¿ Buyer à¦…à§à¦¯à¦¾à¦•à¦¾à¦‰à¦¨à§à¦Ÿà§‡à¦° à¦œà¦¨à§à¦¯ à¦¬à§à¦¯à¦¬à¦¹à¦¾à¦° à¦•à¦°à¦¾ à¦¯à¦¾à¦¬à§‡ à¦¨à¦¾"},409);
        if (env.APP_ENV !== "staging" || env.OTP_MODE !== "test") return json({success:false,message:"SMS Provider à¦à¦–à¦¨à§‹ à¦¸à¦‚à¦¯à§à¦•à§à¦¤ à¦¹à§Ÿà¦¨à¦¿à¥¤ à¦²à¦¾à¦‡à¦­ OTP à¦ªà¦¾à¦ à¦¾à¦¨à§‹à¦° à¦¬à§à¦¯à¦¬à¦¸à§à¦¥à¦¾ à¦¨à¦¾ à¦¹à¦“à§Ÿà¦¾ à¦ªà¦°à§à¦¯à¦¨à§à¦¤ à¦…à¦°à§à¦¡à¦¾à¦° à¦¨à¦¿à¦¶à§à¦šà¦¿à¦¤ à¦•à¦°à¦¾ à¦¯à¦¾à¦¬à§‡ à¦¨à¦¾à¥¤"},503);
        await env.DB.prepare("DELETE FROM checkout_otp_request_log WHERE created_at < datetime('now','-1 day')").run();
        const clientIp = request.headers.get("CF-Connecting-IP") || "missing-ip";
        const phoneBlocked = await recordOtpRequestAttempt(await makeLoginRateKey("checkout-otp-phone",phone),5);
        const ipBlocked = await recordOtpRequestAttempt(await makeLoginRateKey("checkout-otp-ip",clientIp),20);
        if (phoneBlocked || ipBlocked) return json({success:false,message:"OTP à¦…à¦¨à§à¦°à§‹à¦§à§‡à¦° à¦¸à§€à¦®à¦¾ à¦¶à§‡à¦· à¦¹à§Ÿà§‡à¦›à§‡à¥¤ à¦ªà¦°à§‡ à¦†à¦¬à¦¾à¦° à¦šà§‡à¦·à§à¦Ÿà¦¾ à¦•à¦°à§à¦¨à¥¤"},429);
        const recent = await env.DB.prepare("SELECT created_at FROM checkout_otp_request_log WHERE phone=? ORDER BY created_at DESC LIMIT 1").bind(phone).first();
        if (recent) {
          const age = (Date.now()-new Date(String(recent.created_at).replace(" ","T")+"Z").getTime())/1000;
          if (Number.isFinite(age) && age < 30) return json({success:false,message:"à¦¨à¦¤à§à¦¨ OTP à¦ªà¦¾à¦ à¦¾à¦¨à§‹à¦° à¦†à¦—à§‡ à§©à§¦ à¦¸à§‡à¦•à§‡à¦¨à§à¦¡ à¦…à¦ªà§‡à¦•à§à¦·à¦¾ à¦•à¦°à§à¦¨"},429);
        }
        const daily = await env.DB.prepare("SELECT COUNT(*) AS total FROM checkout_otp_request_log WHERE phone=? AND created_at >= datetime('now','-1 day')").bind(phone).first();
        if (Number(daily?.total||0)>=5) return json({success:false,message:"à¦†à¦œà¦•à§‡à¦° OTP à¦ªà¦¾à¦ à¦¾à¦¨à§‹à¦° à¦¸à§€à¦®à¦¾ à¦¶à§‡à¦· à¦¹à§Ÿà§‡à¦›à§‡"},429);
        const digits = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6,"0");
        const key = await getAuthKey();
        const digest = await crypto.subtle.sign("HMAC",key,encoder.encode(phone+":"+digits));
        const otpHash = toBase64Url(new Uint8Array(digest));
        await env.DB.batch([
          env.DB.prepare("INSERT INTO checkout_otp_verifications(phone,otp_hash,expires_at,attempts,created_at) VALUES(?,?,datetime('now','+90 seconds'),0,datetime('now')) ON CONFLICT(phone) DO UPDATE SET otp_hash=excluded.otp_hash,expires_at=excluded.expires_at,attempts=0,created_at=datetime('now')").bind(phone,otpHash),
          env.DB.prepare("INSERT INTO checkout_otp_request_log(phone,created_at) VALUES(?,datetime('now'))").bind(phone)
        ]);
        return json({success:true,message:"Checkout OTP à¦¤à§ˆà¦°à¦¿ à¦¹à§Ÿà§‡à¦›à§‡; Staging Test Mode",test_otp:digits,expires_in_seconds:90,mode:"test"},201);
      }

      // CHECKOUT: SERVER-PRICED, BATCHED, WITH STOCK GUARD TRIGGER
      if (url.pathname === "/api/checkout" && request.method === "POST") {
        const body = await readJson(request);
        const name = String(body.name||"").trim();
        const emailRaw = String(body.email||"").trim().toLowerCase();
        const email = emailRaw || null;
        const phone = String(body.phone||"").trim();
        const otp = String(body.otp||"").trim();
        const idempotencyKey = String(request.headers.get("Idempotency-Key")||"").trim();
        if (!/^[A-Za-z0-9._:-]{8,128}$/.test(idempotencyKey)) return json({success:false,message:"à¦…à¦°à§à¦¡à¦¾à¦° à¦¨à¦¿à¦°à¦¾à¦ªà¦¦à§‡ à¦œà¦®à¦¾ à¦¦à¦¿à¦¤à§‡ Idempotency-Key à¦ªà§à¦°à§Ÿà§‹à¦œà¦¨"},400);
        if (!name || name.length>100) return json({success:false,message:"à¦†à¦ªà¦¨à¦¾à¦° à¦ªà§‚à¦°à§à¦£ à¦¨à¦¾à¦® à¦¦à¦¿à¦¨"},400);
        if (!/^\+[1-9]\d{7,14}$/.test(phone)) return json({success:false,message:"à¦¸à¦ à¦¿à¦• à¦«à§‹à¦¨ à¦¨à¦®à§à¦¬à¦° à¦¦à¦¿à¦¨, à¦¯à§‡à¦®à¦¨ +8801XXXXXXXXX"},400);
        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({success:false,message:"à¦¸à¦ à¦¿à¦• à¦‡à¦®à§‡à¦‡à¦² à¦ à¦¿à¦•à¦¾à¦¨à¦¾ à¦¦à¦¿à¦¨"},400);
        if (!/^\d{6}$/.test(otp)) return json({success:false,message:"à¦…à¦°à§à¦¡à¦¾à¦° à¦¨à¦¿à¦¶à§à¦šà¦¿à¦¤ à¦•à¦°à¦¤à§‡ à§¬ à¦¸à¦‚à¦–à§à¦¯à¦¾à¦° OTP à¦¦à¦¿à¦¨"},400);
        let buyer = await env.DB.prepare("SELECT id,name,email,phone,role FROM users WHERE phone=?").bind(phone).first();
        if (buyer && buyer.role!=="buyer") return json({success:false,message:"à¦à¦‡ à¦«à§‹à¦¨ à¦¨à¦®à§à¦¬à¦°à¦Ÿà¦¿ Buyer à¦…à§à¦¯à¦¾à¦•à¦¾à¦‰à¦¨à§à¦Ÿà§‡à¦° à¦¨à§Ÿ"},409);
        if (buyer) {
          const previous = await env.DB.prepare("SELECT o.id,o.total_amount,o.payment_status,o.order_status FROM checkout_idempotency c JOIN orders o ON o.id=c.order_id WHERE c.buyer_id=? AND c.idempotency_key=?").bind(buyer.id,idempotencyKey).first();
          if (previous) {
            const token = await createAuthToken({id:buyer.id,name:buyer.name,email:buyer.email,phone:buyer.phone,role:"buyer"});
            return json({success:true,message:"à¦à¦‡ à¦…à¦°à§à¦¡à¦¾à¦°à¦Ÿà¦¿ à¦†à¦—à§‡à¦‡ à¦—à§à¦°à¦¹à¦£ à¦•à¦°à¦¾ à¦¹à§Ÿà§‡à¦›à§‡",order_id:previous.id,total_amount:previous.total_amount,payment_method:"COD",payment_status:previous.payment_status,order_status:previous.order_status,token,user:{id:buyer.id,name:buyer.name,email:buyer.email,phone:buyer.phone,role:"buyer"},already_processed:true});
          }
        }
        const challenge = await env.DB.prepare("SELECT otp_hash,expires_at,attempts FROM checkout_otp_verifications WHERE phone=?").bind(phone).first();
        if (!challenge) return json({success:false,message:"Checkout OTP à¦ªà¦¾à¦“à§Ÿà¦¾ à¦¯à¦¾à§Ÿà¦¨à¦¿à¥¤ à¦¨à¦¤à§à¦¨ OTP à¦¨à¦¿à¦¨à¥¤"},404);
        if (Number(challenge.attempts)>=5) return json({success:false,message:"OTP à¦¯à¦¾à¦šà¦¾à¦‡à§Ÿà§‡à¦° à¦¸à§€à¦®à¦¾ à¦¶à§‡à¦·à¥¤ à¦¨à¦¤à§à¦¨ OTP à¦¨à¦¿à¦¨à¥¤"},429);
        const expiry = Date.parse(String(challenge.expires_at).replace(" ","T")+"Z");
        if (!Number.isFinite(expiry)||expiry<=Date.now()) return json({success:false,message:"OTP-à¦à¦° à§¯à§¦ à¦¸à§‡à¦•à§‡à¦¨à§à¦¡à§‡à¦° à¦®à§‡à§Ÿà¦¾à¦¦ à¦¶à§‡à¦·à¥¤ à¦¨à¦¤à§à¦¨ OTP à¦¨à¦¿à¦¨à¥¤"},410);
        const key = await getAuthKey();
        const digest = await crypto.subtle.sign("HMAC",key,encoder.encode(phone+":"+otp));
        const candidate = toBase64Url(new Uint8Array(digest));
        if (candidate!==challenge.otp_hash) {
          await env.DB.prepare("UPDATE checkout_otp_verifications SET attempts=attempts+1 WHERE phone=? AND attempts<5 AND expires_at>datetime('now')").bind(phone).run();
          return json({success:false,message:"OTP à¦¸à¦ à¦¿à¦• à¦¨à§Ÿà¥¤ à¦†à¦¬à¦¾à¦° à¦šà§‡à¦·à§à¦Ÿà¦¾ à¦•à¦°à§à¦¨à¥¤"},400);
        }
        const rawAddress = String(body.address||"").trim();
        const note = String(body.note||"").trim();
        const address = rawAddress + (note ? "\n\nà¦¨à¦¿à¦°à§à¦¦à§‡à¦¶à¦¨à¦¾: "+note : "");
        const method = String(body.payment_method||"COD").toUpperCase();
        if (method !== "COD") return json({success:false,message:"à¦à¦–à¦¨ à¦¶à§à¦§à§ Cash on Delivery à¦šà¦¾à¦²à§ à¦†à¦›à§‡"},400);
        if (!address || address.length>1000 || note.length>500 || !Array.isArray(body.items) || body.items.length===0 || body.items.length>20) return json({success:false,message:"à¦¸à¦®à§à¦ªà§‚à¦°à§à¦£ à¦¡à§‡à¦²à¦¿à¦­à¦¾à¦°à¦¿ à¦ à¦¿à¦•à¦¾à¦¨à¦¾ à¦à¦¬à¦‚ à§§â€“à§¨à§¦à¦Ÿà¦¿ à¦ªà¦£à§à¦¯ à¦¦à¦¿à¦¨"},400);
        const quantities = new Map();
        for (const item of body.items) {
          const id=Number(item.product_id), quantity=Number(item.quantity);
          if (!Number.isInteger(id)||id<1||!Number.isInteger(quantity)||quantity<1||quantity>100) return json({success:false,message:"à¦ªà¦£à§à¦¯ à¦¬à¦¾ à¦ªà¦°à¦¿à¦®à¦¾à¦£ à¦¸à¦ à¦¿à¦• à¦¨à§Ÿ"},400);
          const sum=(quantities.get(id)||0)+quantity;
          if (sum>100) return json({success:false,message:"à¦ªà§à¦°à¦¤à¦¿ à¦ªà¦£à§à¦¯à§‡ à¦¸à¦°à§à¦¬à§‹à¦šà§à¦š à§§à§¦à§¦à¦Ÿà¦¿ à¦…à¦°à§à¦¡à¦¾à¦° à¦•à¦°à¦¾ à¦¯à¦¾à¦¬à§‡"},400);
          quantities.set(id,sum);
        }
        const orderItems=[]; let total=0;
        for (const [id,quantity] of quantities) {
          const product=await env.DB.prepare("SELECT id,vendor_id,name,price,stock FROM products WHERE id=? AND status='approved'").bind(id).first();
          if (!product) return json({success:false,message:`Product ${id} à¦ªà¦¾à¦“à§Ÿà¦¾ à¦¯à¦¾à§Ÿà¦¨à¦¿ à¦¬à¦¾ à¦…à¦¨à§à¦®à§‹à¦¦à¦¿à¦¤ à¦¨à§Ÿ`},404);
          if (Number(product.stock)<quantity) return json({success:false,message:`${product.name} à¦ªà¦°à§à¦¯à¦¾à¦ªà§à¦¤ à¦¸à§à¦Ÿà¦•à§‡ à¦¨à§‡à¦‡`},409);
          const price=Number(product.price);
          if (!Number.isFinite(price)||price<=0) return json({success:false,message:"à¦ªà¦£à§à¦¯à§‡à¦° à¦®à§‚à¦²à§à¦¯ à¦¸à¦ à¦¿à¦• à¦¨à§Ÿ"},500);
          total += price*quantity;
          orderItems.push({product_id:id,vendor_id:product.vendor_id,quantity,price});
        }
        total=Math.round(total*100)/100;
        if (!buyer && email) {
          const emailOwner = await env.DB.prepare("SELECT id FROM users WHERE email=?").bind(email).first();
          if (emailOwner) return json({success:false,message:"à¦à¦‡ à¦‡à¦®à§‡à¦‡à¦²à¦Ÿà¦¿ à¦…à¦¨à§à¦¯ à¦à¦•à¦Ÿà¦¿ à¦…à§à¦¯à¦¾à¦•à¦¾à¦‰à¦¨à§à¦Ÿà§‡ à¦¬à§à¦¯à¦¬à¦¹à§ƒà¦¤ à¦¹à§Ÿà§‡à¦›à§‡à¥¤ à¦…à¦¨à§à¦¯ à¦‡à¦®à§‡à¦‡à¦² à¦¦à¦¿à¦¨à¥¤"},409);
        }
        if (!buyer) {
          const passwordHash = await hashPassword(crypto.randomUUID()+crypto.randomUUID());
          const created = await env.DB.prepare("INSERT INTO users(name,email,phone,password_hash,role,email_verified,phone_verified,created_at) VALUES(?,?,?,?,'buyer',0,1,datetime('now')) RETURNING id").bind(name,email,phone,passwordHash).first();
          if (!created?.id) return json({success:false,message:"Buyer Account à¦¤à§ˆà¦°à¦¿ à¦•à¦°à¦¾ à¦¯à¦¾à§Ÿà¦¨à¦¿"},500);
          buyer = {id:Number(created.id),name,email,phone,role:"buyer"};
        } else {
          await env.DB.prepare("UPDATE users SET phone_verified=1 WHERE id=? AND role='buyer'").bind(buyer.id).run();
        }
        const buyerId = Number(buyer.id);
        const consumed = await env.DB.prepare("DELETE FROM checkout_otp_verifications WHERE phone=? AND otp_hash=? AND expires_at>datetime('now') AND attempts<5 RETURNING phone").bind(phone,challenge.otp_hash).first();
        if (!consumed) return json({success:false,message:"OTP à¦®à§‡à§Ÿà¦¾à¦¦à§‹à¦¤à§à¦¤à§€à¦°à§à¦£ à¦…à¦¥à¦¬à¦¾ à¦‡à¦¤à¦¿à¦®à¦§à§à¦¯à§‡ à¦¬à§à¦¯à¦¬à¦¹à¦¾à¦° à¦¹à§Ÿà§‡à¦›à§‡à¥¤ à¦¨à¦¤à§à¦¨ OTP à¦¨à¦¿à¦¨à¥¤"},409);
        const order=await env.DB.prepare(`INSERT INTO orders(buyer_id,total_amount,delivery_address,phone,payment_method,payment_status,order_status) VALUES(?,?,?,?, 'cod','unpaid','pending') RETURNING id`).bind(buyerId,total,address,phone).first();
        if (!order?.id) return json({success:false,message:"à¦…à¦°à§à¦¡à¦¾à¦° à¦¤à§ˆà¦°à¦¿ à¦•à¦°à¦¾ à¦¯à¦¾à§Ÿà¦¨à¦¿"},500);
        const statements=[];
        for (const item of orderItems) {
          statements.push(env.DB.prepare(`INSERT INTO order_items(order_id,product_id,vendor_id,quantity,unit_price) VALUES(?,?,?,?,?)`).bind(order.id,item.product_id,item.vendor_id,item.quantity,item.price));
          statements.push(env.DB.prepare(`UPDATE products SET stock=stock-? WHERE id=? AND status='approved' AND stock>=?`).bind(item.quantity,item.product_id,item.quantity));
        }
        statements.push(env.DB.prepare(`INSERT INTO payments(order_id,amount,payment_method,payment_status) VALUES(?,?,'cod','unpaid')`).bind(order.id,total));
        // Insert the unique idempotency record in the same atomic D1 batch as the
        // order items, stock decrements and payment. Concurrent retries can only win once.
        statements.push(env.DB.prepare(
          "INSERT INTO checkout_idempotency(buyer_id,idempotency_key,order_id) VALUES(?,?,?)"
        ).bind(buyerId,idempotencyKey,order.id));
        try {
          const batchResults = await env.DB.batch(statements);

          // D1 conditional UPDATE statements can affect zero rows without throwing.
          // Verify every stock decrement actually changed exactly one product row.
          // If a concurrent checkout consumed stock first, compensate successful
          // decrements and remove all artifacts for this not-accepted order.
          const stockResultIndexes = orderItems.map((_, index) => 1 + index * 2);
          const failedStockIndex = stockResultIndexes.find(index =>
            Number(batchResults?.[index]?.meta?.changes ?? 0) !== 1
          );
          if (failedStockIndex !== undefined) {
            const restoreStatements = [];
            for (let index = 0; index < orderItems.length; index++) {
              const resultIndex = stockResultIndexes[index];
              if (Number(batchResults?.[resultIndex]?.meta?.changes ?? 0) === 1) {
                const item = orderItems[index];
                restoreStatements.push(
                  env.DB.prepare("UPDATE products SET stock=stock+? WHERE id=?")
                    .bind(item.quantity, item.product_id)
                );
              }
            }
            restoreStatements.push(env.DB.prepare("DELETE FROM checkout_idempotency WHERE buyer_id=? AND idempotency_key=?").bind(buyerId,idempotencyKey));
            restoreStatements.push(env.DB.prepare("DELETE FROM payments WHERE order_id=?").bind(order.id));
            restoreStatements.push(env.DB.prepare("DELETE FROM order_items WHERE order_id=?").bind(order.id));
            restoreStatements.push(env.DB.prepare("DELETE FROM orders WHERE id=?").bind(order.id));
            await env.DB.batch(restoreStatements);
            return json({success:false,message:"à¦¸à§à¦Ÿà¦• à¦ªà¦°à¦¿à¦¬à¦°à§à¦¤à¦¿à¦¤ à¦¹à§Ÿà§‡à¦›à§‡; à¦•à¦¾à¦°à§à¦Ÿ à¦°à¦¿à¦«à§à¦°à§‡à¦¶ à¦•à¦°à§‡ à¦†à¦¬à¦¾à¦° à¦šà§‡à¦·à§à¦Ÿà¦¾ à¦•à¦°à§à¦¨"},409);
          }
        } catch (error) {
          // D1 batch is atomic; remove the separately-created order if the batch failed.
          await env.DB.prepare("DELETE FROM orders WHERE id=?").bind(order.id).run();
          const message = String(error?.message || "").toLowerCase();
          if (message.includes("unique") || message.includes("constraint")) {
            const duplicate = await env.DB.prepare(
              "SELECT o.id,o.total_amount,o.payment_status,o.order_status FROM checkout_idempotency c JOIN orders o ON o.id=c.order_id WHERE c.buyer_id=? AND c.idempotency_key=?"
            ).bind(buyerId,idempotencyKey).first();
            if (duplicate) {
              const retryUser={id:buyerId,name:buyer.name||name,email:buyer.email||email,phone,role:"buyer"};
              const retryToken=await createAuthToken(retryUser);
              return json({success:true,message:"à¦à¦‡ à¦…à¦°à§à¦¡à¦¾à¦°à¦Ÿà¦¿ à¦†à¦—à§‡à¦‡ à¦—à§à¦°à¦¹à¦£ à¦•à¦°à¦¾ à¦¹à§Ÿà§‡à¦›à§‡",order_id:duplicate.id,total_amount:duplicate.total_amount,payment_method:"COD",payment_status:duplicate.payment_status,order_status:duplicate.order_status,token:retryToken,user:retryUser,already_processed:true});
            }
          }
          if (message.includes("stock")) return json({success:false,message:"à¦¸à§à¦Ÿà¦• à¦ªà¦°à¦¿à¦¬à¦°à§à¦¤à¦¿à¦¤ à¦¹à§Ÿà§‡à¦›à§‡; à¦•à¦¾à¦°à§à¦Ÿ à¦°à¦¿à¦«à§à¦°à§‡à¦¶ à¦•à¦°à§‡ à¦†à¦¬à¦¾à¦° à¦šà§‡à¦·à§à¦Ÿà¦¾ à¦•à¦°à§à¦¨"},409);
          throw error;
        }
        const user={id:buyerId,name:buyer.name||name,email:buyer.email||email,phone,role:"buyer"};
        const token=await createAuthToken(user);
        return json({success:true,message:"OTP à¦¯à¦¾à¦šà¦¾à¦‡ à¦¸à¦«à¦²; à¦…à¦°à§à¦¡à¦¾à¦° à¦¨à¦¿à¦¶à§à¦šà¦¿à¦¤ à¦¹à§Ÿà§‡à¦›à§‡",order_id:order.id,total_amount:total,payment_method:"COD",payment_status:"unpaid",order_status:"pending",token,user},201);
      }

      // CHECK ORDER STATUS
      const orderMatch = url.pathname.match(
        /^\/api\/orders\/(\d+)$/
      );

      if (orderMatch && request.method === "GET") {
        const orderId = Number(orderMatch[1]);
        const auth = await readAuthToken();
        if (!auth) return json({success:false,message:"à¦…à¦°à§à¦¡à¦¾à¦° à¦¦à§‡à¦–à¦¤à§‡ à¦²à¦—à¦‡à¦¨ à¦•à¦°à§à¦¨"},401);
        const order = await env.DB.prepare(`
          SELECT * FROM orders WHERE id=? AND (?='admin' OR buyer_id=?)
        `).bind(orderId,auth.role,auth.sub).first();

        if (!order) {
          return json({
            success: false,
            message: "Order not found"
          }, 404);
        }

        const items = await env.DB.prepare(`
          SELECT oi.*, p.name
          FROM order_items oi
          JOIN products p ON oi.product_id = p.id
          WHERE oi.order_id = ?
        `).bind(orderId).all();

        const payment = await env.DB.prepare(`
          SELECT payment_method, amount, payment_status
          FROM payments
          WHERE order_id = ?
        `).bind(orderId).first();

        return json({
          success: true,
          order,
          items: items.results,
          payment
        });
      }

      // VENDOR IMAGE UPLOAD â€” private key remains server-side; only approved vendors may upload.
      if (url.pathname === "/api/vendor/upload-image" && request.method === "POST") {
        const auth = await readAuthToken();
        if (!auth || auth.role !== "vendor") return json({success:false,message:"Vendor login required"},401);
        const profile = await env.DB.prepare("SELECT approval_status FROM vendor_profiles WHERE user_id=?").bind(auth.sub).first();
        if (!profile || profile.approval_status !== "approved") return json({success:false,message:"Vendor approval required"},403);
        if (!env.IMAGEKIT_PRIVATE_KEY) return json({success:false,message:"Image storage is not configured on Staging"},503);
        const declaredLength = Number(request.headers.get("Content-Length") || 0);
        if (declaredLength > 5 * 1024 * 1024 + 64 * 1024) return json({success:false,message:"à¦›à¦¬à¦¿à¦° à¦¸à¦°à§à¦¬à§‹à¦šà§à¦š à¦¸à¦¾à¦‡à¦œ à§« MB"},413);
        let form;
        try { form = await request.formData(); } catch (_) { return json({success:false,message:"à¦¸à¦ à¦¿à¦• image upload form à¦¦à¦¿à¦¨"},400); }
        const file = form.get("file");
        if (!file || typeof file.arrayBuffer !== "function" || !file.size) return json({success:false,message:"à¦à¦•à¦Ÿà¦¿ à¦›à¦¬à¦¿ à¦¨à¦¿à¦°à§à¦¬à¦¾à¦šà¦¨ à¦•à¦°à§à¦¨"},400);
        if (file.size > 5 * 1024 * 1024) return json({success:false,message:"à¦›à¦¬à¦¿à¦° à¦¸à¦°à§à¦¬à§‹à¦šà§à¦š à¦¸à¦¾à¦‡à¦œ à§« MB"},413);
        const bytes = new Uint8Array(await file.arrayBuffer());
        let mime = "";
        if (bytes.length >= 3 && bytes[0]===0xff && bytes[1]===0xd8 && bytes[2]===0xff) mime="image/jpeg";
        else if (bytes.length >= 8 && bytes[0]===0x89 && bytes[1]===0x50 && bytes[2]===0x4e && bytes[3]===0x47 && bytes[4]===0x0d && bytes[5]===0x0a && bytes[6]===0x1a && bytes[7]===0x0a) mime="image/png";
        else if (bytes.length >= 12 && String.fromCharCode(...bytes.slice(0,4))==="RIFF" && String.fromCharCode(...bytes.slice(8,12))==="WEBP") mime="image/webp";
        else if (bytes.length >= 6 && ["GIF87a","GIF89a"].includes(String.fromCharCode(...bytes.slice(0,6)))) mime="image/gif";
        if (!mime) return json({success:false,message:"à¦¶à§à¦§à§ à¦†à¦¸à¦² JPEG, PNG, WEBP à¦…à¦¥à¦¬à¦¾ GIF à¦›à¦¬à¦¿ à¦†à¦ªà¦²à§‹à¦¡ à¦•à¦°à¦¾ à¦¯à¦¾à¦¬à§‡"},415);
        const extension = mime==="image/jpeg"?"jpg":mime==="image/png"?"png":mime==="image/webp"?"webp":"gif";
        const safeName = "vendor-" + auth.sub + "-" + crypto.randomUUID() + "." + extension;
        const uploadForm = new FormData();
        uploadForm.append("file", new Blob([bytes],{type:mime}), safeName);
        uploadForm.append("fileName", safeName);
        uploadForm.append("folder", "/onlinebazar-staging/vendors/" + auth.sub + "/products");
        uploadForm.append("useUniqueFileName", "true");
        uploadForm.append("overwriteFile", "false");
        uploadForm.append("isPrivateFile", "false");
        let imageResponse;
        try {
          const basic = btoa(env.IMAGEKIT_PRIVATE_KEY + ":");
          imageResponse = await fetch("https://upload.imagekit.io/api/v1/files/upload", {
            method:"POST",
            headers:{Authorization:"Basic " + basic},
            body:uploadForm
          });
        } catch (_) {
          return json({success:false,message:"Image storage-à¦ à¦¸à¦‚à¦¯à§‹à¦— à¦•à¦°à¦¾ à¦¯à¦¾à¦¯à¦¼à¦¨à¦¿; à¦†à¦¬à¦¾à¦° à¦šà§‡à¦·à§à¦Ÿà¦¾ à¦•à¦°à§à¦¨"},502);
        }
        let imageData={};
        try { imageData=await imageResponse.json(); } catch (_) {}
        if (!imageResponse.ok || typeof imageData.url!=="string" || !imageData.url.startsWith("https://")) {
          const message = imageResponse.status===401 || imageResponse.status===403
            ? "ImageKit Private Key à¦¯à¦¾à¦šà¦¾à¦‡ à¦•à¦°à§à¦¨"
            : imageResponse.status===429 ? "ImageKit upload limit à¦¸à¦¾à¦®à¦¯à¦¼à¦¿à¦•à¦­à¦¾à¦¬à§‡ à¦ªà§‚à¦°à§à¦£; à¦ªà¦°à§‡ à¦šà§‡à¦·à§à¦Ÿà¦¾ à¦•à¦°à§à¦¨"
            : "à¦›à¦¬à¦¿ à¦¸à¦‚à¦°à¦•à§à¦·à¦£ à¦•à¦°à¦¾ à¦¯à¦¾à¦¯à¦¼à¦¨à¦¿; ImageKit response status " + imageResponse.status;
          return json({success:false,message},502);
        }
        return json({success:true,message:"à¦›à¦¬à¦¿ à¦¸à¦«à¦²à¦­à¦¾à¦¬à§‡ à¦†à¦ªà¦²à§‹à¦¡ à¦¹à¦¯à¦¼à§‡à¦›à§‡",image_url:imageData.url,file_id:imageData.fileId||null,file_name:imageData.name||safeName},201);
      }

      // VENDOR PRODUCT HISTORY AND DRAFTS
      if(url.pathname==="/api/vendor/product-history"&&request.method==="GET"){
        const auth=await readAuthToken();if(!auth||auth.role!=="vendor")return json({success:false,message:"Vendor login required"},401);
        const profile=await env.DB.prepare("SELECT approval_status FROM vendor_profiles WHERE user_id=?").bind(auth.sub).first();if(!profile||profile.approval_status!=="approved")return json({success:false,message:"Vendor approval required"},403);
        const products=await env.DB.prepare(`SELECT p.*,COALESCE(SUM(CASE WHEN LOWER(o.order_status)!='cancelled' AND LOWER(o.payment_status)='paid' THEN oi.quantity ELSE 0 END),0) AS sold_quantity,COALESCE(SUM(CASE WHEN LOWER(o.order_status)='cancelled' THEN oi.quantity ELSE 0 END),0) AS cancelled_quantity FROM products p LEFT JOIN order_items oi ON oi.product_id=p.id AND oi.vendor_id=p.vendor_id LEFT JOIN orders o ON o.id=oi.order_id WHERE p.vendor_id=? GROUP BY p.id ORDER BY p.id DESC`).bind(auth.sub).all();
        const drafts=await env.DB.prepare("SELECT * FROM vendor_product_drafts WHERE vendor_id=? ORDER BY updated_at DESC,id DESC").bind(auth.sub).all();const rows=products.results||[],ds=drafts.results||[],sum=k=>rows.reduce((n,x)=>n+Number(x[k]||0),0),approved=rows.filter(x=>x.status==="approved").length;
        return json({success:true,counts:{total_products:rows.length+ds.length,uploaded:rows.length,approved,published:approved,total_sold:sum("sold_quantity"),cancelled:sum("cancelled_quantity"),pending:rows.filter(x=>x.status==="pending").length,drafts:ds.length},products:rows,drafts:ds});
      }
      if(url.pathname==="/api/vendor/product-drafts"&&["GET","POST"].includes(request.method)){
        const auth=await readAuthToken();if(!auth||auth.role!=="vendor")return json({success:false,message:"Vendor login required"},401);
        const profile=await env.DB.prepare("SELECT approval_status FROM vendor_profiles WHERE user_id=?").bind(auth.sub).first();if(!profile||profile.approval_status!=="approved")return json({success:false,message:"Vendor approval required"},403);
        if(request.method==="GET"){const rows=await env.DB.prepare("SELECT * FROM vendor_product_drafts WHERE vendor_id=? ORDER BY updated_at DESC,id DESC").bind(auth.sub).all();return json({success:true,drafts:rows.results||[]});}
        const body=await readJson(request),name=String(body.name||"").trim(),price=Number(body.price),stock=Number(body.stock??0);if(!name||name.length>200||!Number.isFinite(price)||price<=0||!Number.isInteger(stock)||stock<0)return json({success:false,message:"Valid name, price and stock required"},400);
        const draft=await env.DB.prepare("INSERT INTO vendor_product_drafts(vendor_id,name,description,price,stock,image_url,category) VALUES(?,?,?,?,?,?,?) RETURNING *").bind(auth.sub,name,String(body.description||""),price,stock,String(body.image_url||""),String(body.category||"General")).first();return json({success:true,message:"Product saved as draft",draft},201);
      }
      const draftParts=url.pathname.split("/");
      if(draftParts[1]==="api"&&draftParts[2]==="vendor"&&draftParts[3]==="product-drafts"&&draftParts.length>=5&&["DELETE","POST"].includes(request.method)){
        const auth=await readAuthToken();if(!auth||auth.role!=="vendor")return json({success:false,message:"Vendor login required"},401);
        const profile=await env.DB.prepare("SELECT approval_status FROM vendor_profiles WHERE user_id=?").bind(auth.sub).first();if(!profile||profile.approval_status!=="approved")return json({success:false,message:"Vendor approval required"},403);
        const id=Number(draftParts[4]),action=draftParts[5]||"",draft=await env.DB.prepare("SELECT * FROM vendor_product_drafts WHERE id=? AND vendor_id=?").bind(id,auth.sub).first();if(!draft)return json({success:false,message:"Draft not found"},404);
        if(request.method==="DELETE"&&!action){await env.DB.prepare("DELETE FROM vendor_product_drafts WHERE id=? AND vendor_id=?").bind(id,auth.sub).run();return json({success:true,message:"Draft deleted"});}
        if(request.method==="POST"&&action==="submit"){const product=await env.DB.prepare("INSERT INTO products(vendor_id,name,description,price,stock,image_url,category,status) VALUES(?,?,?,?,?,?,?,'pending') RETURNING *").bind(auth.sub,draft.name,draft.description,draft.price,draft.stock,draft.image_url,draft.category).first();await env.DB.prepare("DELETE FROM vendor_product_drafts WHERE id=? AND vendor_id=?").bind(id,auth.sub).run();return json({success:true,message:"Draft submitted for admin approval",product},201);}
        return json({success:false,message:"Invalid draft action"},400);
      }

      // VENDOR: OWN PRODUCTS (create, list, edit, delete)
      if (url.pathname === "/api/vendor/products" && ["GET", "POST"].includes(request.method)) {
        const auth = await readAuthToken();
        if (!auth || auth.role !== "vendor") return json({ success:false, message:"Vendor login required" }, 401);
        const profile = await env.DB.prepare("SELECT approval_status FROM vendor_profiles WHERE user_id = ?").bind(auth.sub).first();
        if (!profile) return json({ success:false, message:"Vendor profile not found" }, 404);
        if (request.method === "GET") {
          // Vendors may always view their own products, including pending/rejected
          // submissions. The owner filter prevents cross-vendor data access.
          const rows = await env.DB.prepare("SELECT * FROM products WHERE vendor_id = ? ORDER BY id DESC LIMIT 100").bind(auth.sub).all();
          return json({ success:true, products: rows.results || [] });
        }
        // Creating products remains restricted to approved vendor accounts.
        if (profile.approval_status !== "approved") return json({ success:false, message:"Vendor approval required" }, 403);
        const body = await readJson(request);
        const name = String(body.name || "").trim();
        const price = Number(body.price);
        const stock = Number(body.stock ?? 0);
        if (!name || name.length > 200 || !Number.isFinite(price) || price <= 0 || !Number.isInteger(stock) || stock < 0) return json({ success:false, message:"Valid name, price and stock required" }, 400);
        const product = await env.DB.prepare(`INSERT INTO products (vendor_id,name,description,price,stock,image_url,category,status) VALUES (?,?,?,?,?,?,?,'pending') RETURNING *`).bind(auth.sub,name,String(body.description||""),price,stock,String(body.image_url||""),String(body.category||"General")).first();
        return json({ success:true, message:"Product submitted for admin approval", product }, 201);
      }
      const vendorProductMatch = url.pathname.match(/^\/api\/vendor\/products\/(\d+)$/);
      if (vendorProductMatch && ["PATCH", "DELETE"].includes(request.method)) {
        const auth = await readAuthToken();
        if (!auth || auth.role !== "vendor") return json({ success:false, message:"Vendor login required" }, 401);
        const profile = await env.DB.prepare("SELECT approval_status FROM vendor_profiles WHERE user_id = ?").bind(auth.sub).first();
        if (!profile || profile.approval_status !== "approved") return json({success:false,message:"Vendor approval required"},403);
        const id = Number(vendorProductMatch[1]);
        const owned = await env.DB.prepare("SELECT id FROM products WHERE id = ? AND vendor_id = ?").bind(id,auth.sub).first();
        if (!owned) return json({ success:false, message:"Product not found" }, 404);
        if (request.method === "DELETE") {
          const linked = await env.DB.prepare("SELECT id FROM order_items WHERE product_id = ? LIMIT 1").bind(id).first();
          if (linked) return json({ success:false, message:"Ordered products cannot be deleted; set stock to zero instead" }, 409);
          await env.DB.prepare("DELETE FROM products WHERE id = ? AND vendor_id = ?").bind(id,auth.sub).run();
          return json({ success:true, message:"Product deleted" });
        }
        const body = await readJson(request);
        const name = body.name === undefined ? null : String(body.name).trim();
        const price = body.price === undefined ? null : Number(body.price);
        const stock = body.stock === undefined ? null : Number(body.stock);
        if (name !== null && (!name || name.length > 200)) return json({success:false,message:"Invalid product name"},400);
        if (price !== null && (!Number.isFinite(price) || price <= 0)) return json({success:false,message:"Invalid price"},400);
        if (stock !== null && (!Number.isInteger(stock) || stock < 0)) return json({success:false,message:"Invalid stock"},400);
        const before = await env.DB.prepare("SELECT stock FROM products WHERE id=? AND vendor_id=?").bind(id,auth.sub).first();
        const requiresReapproval=(name!==null||body.description!==undefined||price!==null||body.image_url!==undefined||body.category!==undefined)?1:0;
        const updated = await env.DB.prepare(`UPDATE products SET name=COALESCE(?,name), description=COALESCE(?,description), price=COALESCE(?,price), stock=COALESCE(?,stock), image_url=COALESCE(?,image_url), category=COALESCE(?,category), status=CASE WHEN ?=1 THEN 'pending' ELSE status END WHERE id=? AND vendor_id=? RETURNING *`).bind(name,body.description===undefined?null:String(body.description),price,stock,body.image_url===undefined?null:String(body.image_url),body.category===undefined?null:String(body.category),requiresReapproval,id,auth.sub).first();
        if (updated && stock !== null && Number(before?.stock) !== Number(updated.stock)) {
          const delta=Number(updated.stock)-Number(before?.stock||0);
          await env.DB.prepare("INSERT INTO vendor_inventory_movements(vendor_id,product_id,movement_type,quantity_delta,previous_stock,new_stock,reason) VALUES(?,?,?,?,?,?,?)").bind(auth.sub,id,delta>0?"stock_in":delta<0?"stock_out":"adjustment",delta,Number(before?.stock||0),Number(updated.stock),"Vendor stock adjustment").run();
        }
        return json({success:true,message:"Product updated and submitted for re-approval",product:updated});
      }

      // VENDOR: OWN ORDERS AND SALES SUMMARY
      if (url.pathname === "/api/vendor/orders" && request.method === "GET") {
        const auth = await readAuthToken();
        if (!auth || auth.role !== "vendor") return json({success:false,message:"Vendor login required"},401);
        const profile = await env.DB.prepare("SELECT approval_status FROM vendor_profiles WHERE user_id=?").bind(auth.sub).first();
        if (!profile || profile.approval_status !== "approved") return json({success:false,message:"Vendor approval required"},403);
        const rows = await env.DB.prepare(`SELECT o.id AS order_id,o.order_status,o.payment_status,o.payment_method,o.created_at,o.delivery_address,o.phone AS customer_phone,buyer.name AS customer_name,buyer.email AS customer_email,oi.product_id,p.name AS product_name,oi.quantity,oi.unit_price,(oi.quantity*oi.unit_price) AS line_total FROM order_items oi JOIN orders o ON o.id=oi.order_id JOIN products p ON p.id=oi.product_id JOIN users buyer ON buyer.id=o.buyer_id WHERE oi.vendor_id=? ORDER BY o.created_at DESC LIMIT 200`).bind(auth.sub).all();
        return json({success:true,orders:rows.results||[]});
      }
      if (url.pathname === "/api/vendor/sales" && request.method === "GET") {
        const auth = await readAuthToken();
        if (!auth || auth.role !== "vendor") return json({success:false,message:"Vendor login required"},401);
        const profile = await env.DB.prepare("SELECT approval_status,commission_rate FROM vendor_profiles WHERE user_id=?").bind(auth.sub).first();
        if (!profile || profile.approval_status !== "approved") return json({success:false,message:"Vendor approval required"},403);
        const totals = await env.DB.prepare(`SELECT COALESCE(SUM(oi.quantity*oi.unit_price),0) AS gross_sales,COUNT(DISTINCT oi.order_id) AS order_count,COALESCE(SUM(oi.quantity),0) AS items_sold FROM order_items oi JOIN orders o ON o.id=oi.order_id WHERE oi.vendor_id=? AND o.order_status!='cancelled' AND LOWER(o.payment_status)='paid'`).bind(auth.sub).first();
        const commissionRate = Number(profile.commission_rate || 0);
        const gross = Number(totals?.gross_sales || 0);
        return json({success:true,commission_rate:commissionRate,gross_sales:gross,estimated_commission:Math.round(gross*commissionRate)/100,estimated_vendor_earning:Math.round(gross*(100-commissionRate))/100,order_count:Number(totals?.order_count||0),items_sold:Number(totals?.items_sold||0)});
      }


      // VENDOR DASHBOARD: shop profile, inventory history, earnings, payouts and support.
      const vendorDashboardAuth = async () => {
        const auth=await readAuthToken();
        if(!auth || auth.role!=="vendor") return {error:json({success:false,message:"Vendor login required"},401)};
        const profile=await env.DB.prepare("SELECT user_id,shop_name,shop_description,address,approval_status,commission_rate FROM vendor_profiles WHERE user_id=? LIMIT 1").bind(auth.sub).first();
        if(!profile) return {error:json({success:false,message:"Vendor profile not found"},404)};
        if(profile.approval_status!=="approved") return {error:json({success:false,message:"Vendor approval required"},403)};
        return {auth,profile};
      };

      if(url.pathname==="/api/vendor/profile" && ["GET","PATCH"].includes(request.method)){
        const access=await vendorDashboardAuth();if(access.error)return access.error;
        if(request.method==="GET")return json({success:true,profile:access.profile});
        const body=await readJson(request);
        const shopName=body.shop_name===undefined?null:String(body.shop_name).trim();
        const description=body.shop_description===undefined?null:String(body.shop_description).trim();
        const address=body.address===undefined?null:String(body.address).trim();
        if(shopName!==null&&(!shopName||shopName.length>160))return json({success:false,message:"à¦¦à§‹à¦•à¦¾à¦¨à§‡à¦° à¦¨à¦¾à¦® à§§-à§§à§¬à§¦ à¦…à¦•à§à¦·à¦°à§‡à¦° à¦®à¦§à§à¦¯à§‡ à¦¦à¦¿à¦¨"},400);
        if(description!==null&&description.length>2000)return json({success:false,message:"à¦¦à§‹à¦•à¦¾à¦¨à§‡à¦° à¦¬à¦¿à¦¬à¦°à¦£ à¦¸à¦°à§à¦¬à§‹à¦šà§à¦š à§¨à§¦à§¦à§¦ à¦…à¦•à§à¦·à¦°"},400);
        if(address!==null&&address.length>500)return json({success:false,message:"à¦¦à§‹à¦•à¦¾à¦¨à§‡à¦° à¦ à¦¿à¦•à¦¾à¦¨à¦¾ à¦¸à¦°à§à¦¬à§‹à¦šà§à¦š à§«à§¦à§¦ à¦…à¦•à§à¦·à¦°"},400);
        const updated=await env.DB.prepare("UPDATE vendor_profiles SET shop_name=COALESCE(?,shop_name),shop_description=COALESCE(?,shop_description),address=COALESCE(?,address) WHERE user_id=? RETURNING user_id,shop_name,shop_description,address,approval_status,commission_rate").bind(shopName,description,address,access.auth.sub).first();
        return json({success:true,profile:updated,message:"à¦¦à§‹à¦•à¦¾à¦¨à§‡à¦° à¦¤à¦¥à§à¦¯ à¦¸à¦‚à¦°à¦•à§à¦·à¦£ à¦¹à§Ÿà§‡à¦›à§‡"});
      }

      if(url.pathname==="/api/vendor/inventory" && request.method==="GET"){
        const access=await vendorDashboardAuth();if(access.error)return access.error;
        const [products,movements]=await Promise.all([
          env.DB.prepare("SELECT id,name,stock,price,status FROM products WHERE vendor_id=? ORDER BY name COLLATE NOCASE").bind(access.auth.sub).all(),
          env.DB.prepare("SELECT m.id,m.product_id,p.name AS product_name,m.movement_type,m.quantity_delta,m.previous_stock,m.new_stock,m.reason,m.created_at FROM vendor_inventory_movements m JOIN products p ON p.id=m.product_id WHERE m.vendor_id=? ORDER BY m.created_at DESC,m.id DESC LIMIT 200").bind(access.auth.sub).all()
        ]);
        return json({success:true,products:products.results||[],movements:movements.results||[],low_stock:(products.results||[]).filter(p=>Number(p.stock)<=5),out_of_stock:(products.results||[]).filter(p=>Number(p.stock)===0)});
      }

      if(url.pathname==="/api/vendor/earnings" && request.method==="GET"){
        const access=await vendorDashboardAuth();if(access.error)return access.error;
        const vendorId=Number(access.auth.sub),rate=Number(access.profile.commission_rate||0);
        // COD sales are eligible only after the rider's collection is verified.
        await env.DB.prepare(`
          INSERT OR IGNORE INTO vendor_earnings_ledger
            (vendor_id,order_id,product_id,quantity,gross_amount,commission_rate,commission_amount,net_amount,earning_date)
          SELECT oi.vendor_id,o.id,oi.product_id,oi.quantity,
            ROUND(oi.quantity*oi.unit_price,2),?,
            ROUND(oi.quantity*oi.unit_price*?/100,2),
            ROUND(oi.quantity*oi.unit_price*(100-?)/100,2),
            COALESCE((SELECT dc.collected_at FROM delivery_collections dc WHERE dc.order_id=o.id AND dc.collection_status='verified' ORDER BY dc.id DESC LIMIT 1),NULLIF(o.delivered_at,''),o.created_at)
          FROM order_items oi JOIN orders o ON o.id=oi.order_id
          WHERE oi.vendor_id=? AND LOWER(o.payment_status)='paid' AND o.order_status!='cancelled'
            AND (LOWER(o.payment_method)!='cod' OR EXISTS(
              SELECT 1 FROM delivery_collections dc WHERE dc.order_id=o.id AND dc.collection_status='verified'
            ))
        `).bind(rate,rate,rate,vendorId).run();
        const period=String(url.searchParams.get("period")||"all");
        const dateFilter=period==="daily"?"date(earning_date)=date('now')":period==="weekly"?"earning_date>=datetime('now','-7 days')":period==="monthly"?"earning_date>=datetime('now','start of month')":"1=1";
        const [summary,rows,payouts]=await Promise.all([
          env.DB.prepare(`SELECT COALESCE(SUM(gross_amount),0) gross_sales,COALESCE(SUM(commission_amount),0) commission,COALESCE(SUM(net_amount),0) net_earnings,COUNT(DISTINCT order_id) order_count,COALESCE(SUM(quantity),0) items_sold FROM vendor_earnings_ledger WHERE vendor_id=? AND ${dateFilter}`).bind(vendorId).first(),
          env.DB.prepare(`SELECT l.order_id,l.product_id,p.name product_name,l.quantity,l.gross_amount,l.commission_rate,l.commission_amount,l.net_amount,l.earning_date FROM vendor_earnings_ledger l JOIN products p ON p.id=l.product_id WHERE l.vendor_id=? AND ${dateFilter} ORDER BY l.earning_date DESC,l.id DESC LIMIT 200`).bind(vendorId).all(),
          env.DB.prepare("SELECT id,amount,payout_method,status,payment_reference,admin_note,created_at,reviewed_at,paid_at FROM vendor_payout_requests WHERE vendor_id=? ORDER BY id DESC LIMIT 100").bind(vendorId).all()
        ]);
        const paid=(payouts.results||[]).filter(p=>p.status==="paid").reduce((n,p)=>n+Number(p.amount),0);
        const reserved=(payouts.results||[]).filter(p=>["pending","approved"].includes(p.status)).reduce((n,p)=>n+Number(p.amount),0);
        const allNet=await env.DB.prepare("SELECT COALESCE(SUM(net_amount),0) total FROM vendor_earnings_ledger WHERE vendor_id=?").bind(vendorId).first();
        const allOutstanding=Math.max(0,Number(allNet?.total||0)-paid);
        return json({success:true,period,summary:summary||{},ledger:rows.results||[],payouts:payouts.results||[],paid_amount:paid,outstanding_amount:allOutstanding,available_for_payout:Math.max(0,allOutstanding-reserved)});
      }

      if(url.pathname==="/api/vendor/payout-requests" && ["GET","POST"].includes(request.method)){
        const access=await vendorDashboardAuth();if(access.error)return access.error;
        if(request.method==="GET"){
          const rows=await env.DB.prepare("SELECT id,amount,payout_method,payout_note,status,payment_reference,admin_note,created_at,reviewed_at,paid_at FROM vendor_payout_requests WHERE vendor_id=? ORDER BY id DESC LIMIT 100").bind(access.auth.sub).all();
          return json({success:true,requests:rows.results||[]});
        }
        const body=await readJson(request),amount=Number(body.amount),method=String(body.payout_method||"");
        const vendorId=Number(access.auth.sub),rate=Number(access.profile.commission_rate||0);
        await env.DB.prepare(`
          INSERT OR IGNORE INTO vendor_earnings_ledger
            (vendor_id,order_id,product_id,quantity,gross_amount,commission_rate,commission_amount,net_amount,earning_date)
          SELECT oi.vendor_id,o.id,oi.product_id,oi.quantity,ROUND(oi.quantity*oi.unit_price,2),?,
            ROUND(oi.quantity*oi.unit_price*?/100,2),ROUND(oi.quantity*oi.unit_price*(100-?)/100,2),
            COALESCE((SELECT dc.collected_at FROM delivery_collections dc WHERE dc.order_id=o.id AND dc.collection_status='verified' ORDER BY dc.id DESC LIMIT 1),NULLIF(o.delivered_at,''),o.created_at)
          FROM order_items oi JOIN orders o ON o.id=oi.order_id
          WHERE oi.vendor_id=? AND LOWER(o.payment_status)='paid' AND o.order_status!='cancelled'
            AND (LOWER(o.payment_method)!='cod' OR EXISTS(
              SELECT 1 FROM delivery_collections dc WHERE dc.order_id=o.id AND dc.collection_status='verified'
            ))
        `).bind(rate,rate,rate,vendorId).run();
        const requestKey=String(request.headers.get("Idempotency-Key")||"").trim();
        if(!requestKey||requestKey.length>128)return json({success:false,message:"Idempotency-Key header required"},400);
        if(!Number.isFinite(amount)||amount<=0||!["bkash","nagad","rocket","bank"].includes(method))return json({success:false,message:"à¦¸à¦ à¦¿à¦• à¦ªà¦°à¦¿à¦®à¦¾à¦£ à¦“ à¦ªà§‡à¦†à¦‰à¦Ÿ à¦ªà¦¦à§à¦§à¦¤à¦¿ à¦¦à¦¿à¦¨"},400);
        const note=String(body.payout_note||"").trim();if(note.length>300)return json({success:false,message:"à¦¨à§‹à¦Ÿ à¦¸à¦°à§à¦¬à§‹à¦šà§à¦š à§©à§¦à§¦ à¦…à¦•à§à¦·à¦°"},400);
        const prior=await env.DB.prepare("SELECT id,amount,payout_method,status,created_at FROM vendor_payout_requests WHERE vendor_id=? AND request_key=?").bind(access.auth.sub,requestKey).first();
        if(prior)return json({success:true,replayed:true,request:prior});
        const created=await env.DB.prepare(`
          INSERT OR IGNORE INTO vendor_payout_requests(vendor_id,request_key,amount,payout_method,payout_note)
          SELECT ?,?,?,?,?
          WHERE ? <= (
            SELECT MAX(0,COALESCE((SELECT SUM(net_amount) FROM vendor_earnings_ledger WHERE vendor_id=?),0)
              -COALESCE((SELECT SUM(amount) FROM vendor_payout_requests WHERE vendor_id=? AND status='paid'),0)
              -COALESCE((SELECT SUM(amount) FROM vendor_payout_requests WHERE vendor_id=? AND status IN ('pending','approved')),0))
          )
          RETURNING id,amount,payout_method,status,created_at
        `).bind(access.auth.sub,requestKey,amount,method,note,amount,access.auth.sub,access.auth.sub,access.auth.sub).first();
        if(!created){const replay=await env.DB.prepare("SELECT id,amount,payout_method,status,created_at FROM vendor_payout_requests WHERE vendor_id=? AND request_key=?").bind(access.auth.sub,requestKey).first();if(replay)return json({success:true,replayed:true,request:replay});return json({success:false,message:"à¦ªà¦°à§à¦¯à¦¾à¦ªà§à¦¤ à¦‰à¦¤à§à¦¤à§‹à¦²à¦¨à¦¯à§‹à¦—à§à¦¯ à¦¬à§à¦¯à¦¾à¦²à§‡à¦¨à§à¦¸ à¦¨à§‡à¦‡"},409);}
        return json({success:true,message:"à¦ªà§‡à¦†à¦‰à¦Ÿ à¦…à¦¨à§à¦°à§‹à¦§ à¦œà¦®à¦¾ à¦¹à§Ÿà§‡à¦›à§‡; Admin à¦ªà¦°à§à¦¯à¦¾à¦²à§‹à¦šà¦¨à¦¾à¦° à¦…à¦ªà§‡à¦•à§à¦·à¦¾à§Ÿ",request:created},201);
      }

      if(url.pathname==="/api/vendor/support-tickets" && ["GET","POST"].includes(request.method)){
        const access=await vendorDashboardAuth();if(access.error)return access.error;
        if(request.method==="GET"){
          const rows=await env.DB.prepare("SELECT id,subject,category,message,status,admin_reply,created_at,updated_at FROM vendor_support_tickets WHERE vendor_id=? ORDER BY id DESC LIMIT 100").bind(access.auth.sub).all();
          return json({success:true,tickets:rows.results||[]});
        }
        const body=await readJson(request),subject=String(body.subject||"").trim(),message=String(body.message||"").trim(),category=String(body.category||"general").trim();
        if(!subject||subject.length>160||!message||message.length>5000||!["general","orders","products","payments","account"].includes(category))return json({success:false,message:"à¦¬à¦¿à¦·à§Ÿ, à¦¬à¦¿à¦­à¦¾à¦— à¦“ à§«à§¦à§¦à§¦ à¦…à¦•à§à¦·à¦°à§‡à¦° à¦®à¦§à§à¦¯à§‡ à¦¬à¦¾à¦°à§à¦¤à¦¾ à¦¦à¦¿à¦¨"},400);
        const ticket=await env.DB.prepare("INSERT INTO vendor_support_tickets(vendor_id,subject,category,message) VALUES(?,?,?,?) RETURNING id,subject,category,message,status,created_at").bind(access.auth.sub,subject,category,message).first();
        return json({success:true,message:"à¦¸à¦¾à¦ªà§‹à¦°à§à¦Ÿ à¦Ÿà¦¿à¦•à¦¿à¦Ÿ à¦œà¦®à¦¾ à¦¹à§Ÿà§‡à¦›à§‡",ticket},201);
      }

      const vendorTicketMatch=url.pathname.match(/^\/api\/vendor\/support-tickets\/(\d+)$/);
      if(vendorTicketMatch&&request.method==="GET"){
        const access=await vendorDashboardAuth();if(access.error)return access.error;
        const ticket=await env.DB.prepare("SELECT id,subject,category,message,status,admin_reply,created_at,updated_at FROM vendor_support_tickets WHERE id=? AND vendor_id=?").bind(Number(vendorTicketMatch[1]),access.auth.sub).first();
        if(!ticket)return json({success:false,message:"à¦¸à¦¾à¦ªà§‹à¦°à§à¦Ÿ à¦Ÿà¦¿à¦•à¦¿à¦Ÿ à¦ªà¦¾à¦“à§Ÿà¦¾ à¦¯à¦¾à§Ÿà¦¨à¦¿"},404);
        return json({success:true,ticket});
      }

      // ADMIN REVIEW OF VENDOR PAYOUT REQUESTS.
      if(url.pathname==="/api/admin/vendor-payout-requests" && request.method==="GET"){
        if(!(await isAdmin("payments.view")))return json({success:false,message:"Admin permission required"},403);
        const rows=await env.DB.prepare("SELECT r.id,r.vendor_id,u.name AS vendor_name,v.shop_name,r.amount,r.payout_method,r.payout_note,r.status,r.payment_reference,r.admin_note,r.created_at,r.reviewed_at,r.paid_at FROM vendor_payout_requests r JOIN users u ON u.id=r.vendor_id JOIN vendor_profiles v ON v.user_id=r.vendor_id ORDER BY r.id DESC LIMIT 300").all();
        return json({success:true,requests:rows.results||[]});
      }
      const adminVendorPayoutMatch=url.pathname.match(/^\/api\/admin\/vendor-payout-requests\/(\d+)$/);
      if(adminVendorPayoutMatch&&request.method==="PATCH"){
        if(!(await isAdmin("payments.view")))return json({success:false,message:"Admin permission required"},403);
        const body=await readJson(request),id=Number(adminVendorPayoutMatch[1]),status=String(body.status||"");
        const existing=await env.DB.prepare("SELECT id,status FROM vendor_payout_requests WHERE id=?").bind(id).first();
        if(!existing)return json({success:false,message:"Payout request not found"},404);
        const allowed=(existing.status==="pending"&&["approved","rejected"].includes(status))||(existing.status==="approved"&&status==="paid");
        if(!allowed)return json({success:false,message:"Invalid payout status transition"},409);
        const reference=body.payment_reference===undefined?null:String(body.payment_reference).trim();
        const note=body.admin_note===undefined?null:String(body.admin_note).trim();
        if(status==="paid"&&(!reference||reference.length>160))return json({success:false,message:"Paid status requires a payment reference"},400);
        if(reference!==null&&reference.length>160)return json({success:false,message:"Payment reference too long"},400);
        if(note!==null&&note.length>1000)return json({success:false,message:"Admin note too long"},400);
        const auth=await readAuthToken();
        const reviewerId=auth?.role==="admin"?auth.sub:null;
        const updated=await env.DB.prepare("UPDATE vendor_payout_requests SET status=?,payment_reference=COALESCE(?,payment_reference),admin_note=COALESCE(?,admin_note),reviewed_by=?,reviewed_at=COALESCE(reviewed_at,datetime('now')),paid_at=CASE WHEN ?='paid' THEN datetime('now') ELSE paid_at END WHERE id=? AND status=? RETURNING id,vendor_id,amount,payout_method,status,payment_reference,admin_note,reviewed_at,paid_at").bind(status,reference,note,reviewerId,status,id,existing.status).first();
        if(!updated)return json({success:false,message:"Payout request changed; refresh and retry"},409);
        return json({success:true,request:updated});
      }

      // ADMIN SUPPORT TICKET REVIEW.
      if(url.pathname==="/api/admin/vendor-support-tickets"&&request.method==="GET"){
        if(!(await isAdmin("vendors.manage")))return json({success:false,message:"Admin permission required"},403);
        const rows=await env.DB.prepare("SELECT t.id,t.vendor_id,u.name AS vendor_name,v.shop_name,t.subject,t.category,t.message,t.status,t.admin_reply,t.created_at,t.updated_at FROM vendor_support_tickets t JOIN users u ON u.id=t.vendor_id LEFT JOIN vendor_profiles v ON v.user_id=t.vendor_id ORDER BY t.id DESC LIMIT 300").all();
        return json({success:true,tickets:rows.results||[]});
      }
      const adminVendorTicketMatch=url.pathname.match(/^\/api\/admin\/vendor-support-tickets\/(\d+)$/);
      if(adminVendorTicketMatch&&request.method==="PATCH"){
        if(!(await isAdmin("vendors.manage")))return json({success:false,message:"Admin permission required"},403);
        const body=await readJson(request),status=String(body.status||""),reply=body.admin_reply===undefined?null:String(body.admin_reply).trim();
        if(!["open","in_progress","resolved","closed"].includes(status)||reply!==null&&reply.length>5000)return json({success:false,message:"Invalid support update"},400);
        const updated=await env.DB.prepare("UPDATE vendor_support_tickets SET status=?,admin_reply=COALESCE(?,admin_reply),updated_at=datetime('now') WHERE id=? RETURNING id,vendor_id,subject,status,admin_reply,updated_at").bind(status,reply,Number(adminVendorTicketMatch[1])).first();
        if(!updated)return json({success:false,message:"Support ticket not found"},404);
        return json({success:true,ticket:updated});
      }

      // STAFF ACCESS REQUESTS: staff may request access; only Admin can grant/revoke it.
      const STAFF_REQUESTABLE_PERMISSIONS={
  "riders.manage": "à¦°à¦¾à¦‡à¦¡à¦¾à¦° à¦…à§à¦¯à¦¾à¦•à¦¾à¦‰à¦¨à§à¦Ÿ à¦“ à¦ªà§à¦°à§‹à¦«à¦¾à¦‡à¦² à¦ªà¦°à¦¿à¦šà¦¾à¦²à¦¨à¦¾",
  "riders.earnings.view": "à¦°à¦¾à¦‡à¦¡à¦¾à¦° à¦†à§Ÿ à¦“ à¦•à¦®à¦¿à¦¶à¦¨ à¦¦à§‡à¦–à¦¾",
  "riders.audit.view": "à¦°à¦¾à¦‡à¦¡à¦¾à¦° à¦…à¦¡à¦¿à¦Ÿ à¦¹à¦¿à¦¸à§à¦Ÿà¦°à¦¿ à¦¦à§‡à¦–à¦¾",
  "buyers.view": "à¦•à§à¦°à§‡à¦¤à¦¾à¦¦à§‡à¦° à¦ªà§à¦°à§‹à¦«à¦¾à¦‡à¦² à¦¦à§‡à¦–à¦¾",
  "accounts.manage": "à¦…à§à¦¯à¦¾à¦•à¦¾à¦‰à¦¨à§à¦Ÿ à¦¬à§à¦¯à¦¬à¦¸à§à¦¥à¦¾à¦ªà¦¨à¦¾",
  "accounts.create": "à¦¨à¦¤à§à¦¨ à¦…à§à¦¯à¦¾à¦•à¦¾à¦‰à¦¨à§à¦Ÿ à¦¤à§ˆà¦°à¦¿",
  "accounts.delete": "à¦…à§à¦¯à¦¾à¦•à¦¾à¦‰à¦¨à§à¦Ÿ à¦®à§à¦›à§‡ à¦«à§‡à¦²à¦¾",
  "history.delivery.view": "à¦¡à§‡à¦²à¦¿à¦­à¦¾à¦°à¦¿ à¦¹à¦¿à¦¸à§à¦Ÿà¦°à¦¿ à¦¦à§‡à¦–à¦¾",
  "history.vendor.view": "à¦­à§‡à¦¨à§à¦¡à¦° à¦¹à¦¿à¦¸à§à¦Ÿà¦°à¦¿ à¦¦à§‡à¦–à¦¾",
  "history.buyer.view": "à¦•à§à¦°à§‡à¦¤à¦¾à¦° à¦¹à¦¿à¦¸à§à¦Ÿà¦°à¦¿ à¦¦à§‡à¦–à¦¾",
  "delivery.daily_report": "à¦¦à§ˆà¦¨à¦¿à¦• à¦¡à§‡à¦²à¦¿à¦­à¦¾à¦°à¦¿ à¦°à¦¿à¦ªà§‹à¦°à§à¦Ÿ à¦¦à§‡à¦–à¦¾",
  "vendors.view": "à¦­à§‡à¦¨à§à¦¡à¦° à¦ªà§à¦°à§‹à¦«à¦¾à¦‡à¦² à¦¦à§‡à¦–à¦¾",
  "vendors.manage": "à¦­à§‡à¦¨à§à¦¡à¦° à¦…à§à¦¯à¦¾à¦•à¦¾à¦‰à¦¨à§à¦Ÿ à¦ªà¦°à¦¿à¦šà¦¾à¦²à¦¨à¦¾",
  "delivery.assign": "à¦¡à§‡à¦²à¦¿à¦­à¦¾à¦°à¦¿ à¦…à§à¦¯à¦¾à¦¸à¦¾à¦‡à¦¨ à¦•à¦°à¦¾",
  "riders.payout": "à¦°à¦¾à¦‡à¦¡à¦¾à¦° à¦ªà§‡à¦†à¦‰à¦Ÿ à¦ªà¦°à¦¿à¦šà¦¾à¦²à¦¨à¦¾",
  "cod.view": "COD à¦•à¦¾à¦²à§‡à¦•à¦¶à¦¨ à¦¦à§‡à¦–à¦¾",
  "cod.verify": "COD à¦•à¦¾à¦²à§‡à¦•à¦¶à¦¨ à¦¯à¦¾à¦šà¦¾à¦‡",
  "payments.view": "à¦ªà§‡à¦®à§‡à¦¨à§à¦Ÿ à¦°à§‡à¦•à¦°à§à¦¡ à¦¦à§‡à¦–à¦¾",
  "orders.all.view": "à¦¸à¦¬ à¦…à¦°à§à¦¡à¦¾à¦° à¦¦à§‡à¦–à¦¾",
  "orders.pending.view": "à¦ªà§‡à¦¨à§à¦¡à¦¿à¦‚ à¦…à¦°à§à¦¡à¦¾à¦° à¦¦à§‡à¦–à¦¾",
  "orders.update": "à¦…à¦°à§à¦¡à¦¾à¦°à§‡à¦° à¦¸à§à¦Ÿà§à¦¯à¦¾à¦Ÿà¦¾à¦¸ à¦ªà¦°à¦¿à¦¬à¦°à§à¦¤à¦¨",
  "products.view": "à¦ªà¦£à§à¦¯ à¦¦à§‡à¦–à¦¾",
  "products.approve": "à¦ªà¦£à§à¦¯ à¦…à¦¨à§à¦®à§‹à¦¦à¦¨",
  "products.manage": "à¦ªà¦£à§à¦¯ à¦ªà¦°à¦¿à¦šà¦¾à¦²à¦¨à¦¾",
  "team.members.view": "à¦…à¦§à§€à¦¨à¦¸à§à¦¥ à¦•à¦°à§à¦®à§€à¦¦à§‡à¦° à¦ªà§à¦°à§‹à¦«à¦¾à¦‡à¦² à¦¦à§‡à¦–à¦¾",
  "team.history.view": "à¦…à¦§à§€à¦¨à¦¸à§à¦¥ à¦•à¦°à§à¦®à§€à¦¦à§‡à¦° à¦¹à¦¿à¦¸à§à¦Ÿà¦°à¦¿ à¦¦à§‡à¦–à¦¾"
};
      if(url.pathname==="/api/admin/staff-dashboard-preview"&&request.method==="GET"){
        if(!(await isSuperAdmin()))return json({success:false,message:"à¦¶à§à¦§à§ Super Admin Employee Dashboard Preview à¦¦à§‡à¦–à¦¤à§‡ à¦ªà¦¾à¦°à¦¬à§‡à¦¨"},403);
        const jobRole=String(url.searchParams.get("job_role")||"");
        const allowedRoles=new Set(["manager","assistant_manager","marketing_manager","assistant_marketing_manager","hr_manager","operations_manager","accounts_manager","hr_assistant","marketing_assistant","general_assistant","customer_support_assistant","accounts_assistant","inventory_assistant","staff","staff_supervisor","transport_manager","sales_manager","sales_supervisor"]);
        if(!allowedRoles.has(jobRole))return json({success:false,message:"à¦¸à¦ à¦¿à¦• Employee Role à¦¨à¦¿à¦°à§à¦¬à¦¾à¦šà¦¨ à¦•à¦°à§à¦¨"},400);
        const staffResult=await env.DB.prepare("SELECT id,full_name,username,email,mobile_number,job_role,account_status,created_at FROM staff_accounts WHERE job_role=? ORDER BY full_name,id LIMIT 80").bind(jobRole).all();
        const staff=staffResult.results||[];
        if(!staff.length)return json({success:true,staff:[],grants:[],requests:[]});
        const ids=staff.map(x=>Number(x.id)),placeholders=ids.map(()=>"?").join(",");
        const [grantRows,requestRows,auditRows]=await Promise.all([
          env.DB.prepare("SELECT staff_id,permission_key,created_at FROM staff_access_grants WHERE staff_id IN ("+placeholders+") ORDER BY staff_id,permission_key").bind(...ids).all(),
          env.DB.prepare("SELECT id,staff_id,requested_permissions_json,status,created_at,reviewed_at FROM staff_access_requests WHERE staff_id IN ("+placeholders+") ORDER BY created_at DESC,id DESC LIMIT 200").bind(...ids).all(),
          env.DB.prepare("SELECT staff_id,action,before_json,after_json,occurred_at FROM staff_account_audit_events WHERE staff_id IN ("+placeholders+") ORDER BY id DESC LIMIT 200").bind(...ids).all()
        ]);
        return json({success:true,staff,grants:grantRows.results||[],requests:requestRows.results||[],audit:auditRows.results||[],permissions:STAFF_REQUESTABLE_PERMISSIONS});
      }

      // PAYROLL MANAGEMENT: employee salary structures, monthly runs, item calculations and actual disbursements.
      const payrollAdmin=async(permission)=>{
        const actor=await readAuthToken();
        if(!actor||actor.role!=="admin"||!(await isAdmin(permission))) return null;
        return actor;
      };
      const payrollMoney=value=>Math.round((Number(value)+Number.EPSILON)*100)/100;
      const validPayrollMonth=value=>typeof value==="string"&&/^\d{4}-(0[1-9]|1[0-2])$/.test(value);
      const payrollEmployeeMatch=url.pathname.match(/^\/api\/admin\/payroll\/employees\/(\d+)$/);
      const payrollItemMatch=url.pathname.match(/^\/api\/admin\/payroll\/items\/(\d+)$/);
      const payrollPaymentMatch=url.pathname.match(/^\/api\/admin\/payroll\/items\/(\d+)\/payments$/);
      const payrollRunStatusMatch=url.pathname.match(/^\/api\/admin\/payroll\/runs\/(\d+)\/status$/);

      if(url.pathname==="/api/admin/payroll"&&request.method==="GET"){
        const actor=await payrollAdmin("pages.payroll.view");
        if(!actor) return json({success:false,message:"Payroll access required"},403);
        const month=String(url.searchParams.get("month")||"");
        if(!validPayrollMonth(month)) return json({success:false,message:"Month must use YYYY-MM"},400);
        const employees=await env.DB.prepare("SELECT id,employee_code,full_name,job_title,phone,email,join_date,salary_type,monthly_salary,daily_rate,commission_rate,status,notes,created_at,updated_at FROM payroll_employees ORDER BY CASE status WHEN 'active' THEN 0 ELSE 1 END,full_name,id").all();
        const runs=await env.DB.prepare(`
          SELECT r.id,r.period_month,r.status,r.created_at,COUNT(i.id) AS employee_count,
            COALESCE(SUM(i.net_salary),0) AS net_payroll,
            COALESCE(SUM((SELECT COALESCE(SUM(p.amount),0) FROM payroll_payments p WHERE p.payroll_item_id=i.id)),0) AS paid_amount
          FROM payroll_runs r LEFT JOIN payroll_items i ON i.run_id=r.id
          GROUP BY r.id ORDER BY r.period_month DESC LIMIT 24
        `).all();
        const run=await env.DB.prepare("SELECT id,period_month,status,created_at FROM payroll_runs WHERE period_month=? LIMIT 1").bind(month).first();
        let items=[];
        if(run){
          const rows=await env.DB.prepare(`
            SELECT i.*,e.employee_code,e.full_name,e.job_title,e.phone,e.email,r.period_month,
              COALESCE((SELECT SUM(p.amount) FROM payroll_payments p WHERE p.payroll_item_id=i.id),0) AS paid_amount,
              MAX(0,ROUND(i.net_salary-COALESCE((SELECT SUM(p.amount) FROM payroll_payments p WHERE p.payroll_item_id=i.id),0),2)) AS balance_amount,
              CASE WHEN COALESCE((SELECT SUM(p.amount) FROM payroll_payments p WHERE p.payroll_item_id=i.id),0)>=i.net_salary THEN 'paid'
                   WHEN COALESCE((SELECT SUM(p.amount) FROM payroll_payments p WHERE p.payroll_item_id=i.id),0)>0 THEN 'partial'
                   ELSE 'unpaid' END AS payment_status
            FROM payroll_items i JOIN payroll_employees e ON e.id=i.employee_id JOIN payroll_runs r ON r.id=i.run_id
            WHERE i.run_id=? ORDER BY e.full_name,i.id
          `).bind(run.id).all();
          items=rows.results||[];
        }
        return json({success:true,month,employees:employees.results||[],runs:runs.results||[],run:run||null,items});
      }

      if(url.pathname==="/api/admin/payroll/employees"&&request.method==="GET"){
        const actor=await payrollAdmin("pages.payroll.view");
        if(!actor) return json({success:false,message:"Payroll access required"},403);
        const rows=await env.DB.prepare("SELECT id,employee_code,full_name,job_title,phone,email,join_date,salary_type,monthly_salary,daily_rate,commission_rate,status,notes,created_at,updated_at FROM payroll_employees ORDER BY CASE status WHEN 'active' THEN 0 ELSE 1 END,full_name,id").all();
        return json({success:true,employees:rows.results||[]});
      }

      if(url.pathname==="/api/admin/payroll/employees"&&request.method==="POST"){
        const actor=await payrollAdmin("payroll.manage");
        if(!actor) return json({success:false,message:"Payroll management permission required"},403);
        const body=await readJson(request);
        const employeeCode=String(body.employee_code||"").trim(),fullName=String(body.full_name||"").trim(),jobTitle=String(body.job_title||"").trim(),joinDate=String(body.join_date||"").trim();
        const salaryType=String(body.salary_type||"monthly"),status=String(body.status||"active");
        const phone=String(body.phone||"").trim(),email=String(body.email||"").trim(),notes=String(body.notes||"").trim();
        const monthly=Number(body.monthly_salary||0),daily=Number(body.daily_rate||0),commission=Number(body.commission_rate||0);
        if(employeeCode.length<2||employeeCode.length>40||fullName.length<2||fullName.length>120||jobTitle.length<2||jobTitle.length>120||!/^\d{4}-\d{2}-\d{2}$/.test(joinDate)||!(["monthly","daily","commission"].includes(salaryType))||!(["active","inactive"].includes(status))||phone.length>40||email.length>120||notes.length>2000||![monthly,daily,commission].every(Number.isFinite)||monthly<0||daily<0||commission<0||commission>100)
          return json({success:false,message:"Valid employee details and non-negative salary rates are required"},400);
        const duplicate=await env.DB.prepare("SELECT id FROM payroll_employees WHERE employee_code=? LIMIT 1").bind(employeeCode).first();
        if(duplicate) return json({success:false,message:"Employee code already exists"},409);
        const inserted=await env.DB.prepare(`INSERT INTO payroll_employees(employee_code,full_name,job_title,phone,email,join_date,salary_type,monthly_salary,daily_rate,commission_rate,status,notes,created_by,updated_by) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?) RETURNING id,employee_code,full_name,job_title,phone,email,join_date,salary_type,monthly_salary,daily_rate,commission_rate,status,notes,created_at,updated_at`).bind(employeeCode,fullName,jobTitle,phone||null,email||null,joinDate,salaryType,payrollMoney(monthly),payrollMoney(daily),payrollMoney(commission),status,notes||null,Number(actor.sub),Number(actor.sub)).first();
        if(!inserted) return json({success:false,message:"Employee could not be created"},500);
        await env.DB.prepare("INSERT INTO payroll_audit(actor_user_id,entity_type,entity_id,action,after_json) VALUES(?,'employee',?,'created',?)").bind(Number(actor.sub),inserted.id,JSON.stringify(inserted)).run();
        return json({success:true,employee:inserted},201);
      }

      if(payrollEmployeeMatch&&request.method==="PATCH"){
        const actor=await payrollAdmin("payroll.manage");
        if(!actor) return json({success:false,message:"Payroll management permission required"},403);
        const id=Number(payrollEmployeeMatch[1]);
        if(!Number.isSafeInteger(id)||id<1) return json({success:false,message:"Invalid employee ID"},400);
        const before=await env.DB.prepare("SELECT id,employee_code,full_name,job_title,phone,email,join_date,salary_type,monthly_salary,daily_rate,commission_rate,status,notes FROM payroll_employees WHERE id=?").bind(id).first();
        if(!before) return json({success:false,message:"Payroll employee not found"},404);
        const body=await readJson(request);
        const employeeCode=String(body.employee_code??before.employee_code).trim(),fullName=String(body.full_name??before.full_name).trim(),jobTitle=String(body.job_title??before.job_title).trim(),joinDate=String(body.join_date??before.join_date).trim();
        const salaryType=String(body.salary_type??before.salary_type),status=String(body.status??before.status);
        const phone=String(body.phone??before.phone??"").trim(),email=String(body.email??before.email??"").trim(),notes=String(body.notes??before.notes??"").trim();
        const monthly=Number(body.monthly_salary??before.monthly_salary),daily=Number(body.daily_rate??before.daily_rate),commission=Number(body.commission_rate??before.commission_rate);
        if(employeeCode.length<2||employeeCode.length>40||fullName.length<2||fullName.length>120||jobTitle.length<2||jobTitle.length>120||!/^\d{4}-\d{2}-\d{2}$/.test(joinDate)||!(["monthly","daily","commission"].includes(salaryType))||!(["active","inactive"].includes(status))||phone.length>40||email.length>120||notes.length>2000||![monthly,daily,commission].every(Number.isFinite)||monthly<0||daily<0||commission<0||commission>100)
          return json({success:false,message:"Valid employee details and non-negative salary rates are required"},400);
        const duplicate=await env.DB.prepare("SELECT id FROM payroll_employees WHERE employee_code=? AND id<>? LIMIT 1").bind(employeeCode,id).first();
        if(duplicate) return json({success:false,message:"Employee code already exists"},409);
        const updated=await env.DB.prepare(`UPDATE payroll_employees SET employee_code=?,full_name=?,job_title=?,phone=?,email=?,join_date=?,salary_type=?,monthly_salary=?,daily_rate=?,commission_rate=?,status=?,notes=?,updated_by=?,updated_at=CURRENT_TIMESTAMP WHERE id=? RETURNING id,employee_code,full_name,job_title,phone,email,join_date,salary_type,monthly_salary,daily_rate,commission_rate,status,notes,updated_at`).bind(employeeCode,fullName,jobTitle,phone||null,email||null,joinDate,salaryType,payrollMoney(monthly),payrollMoney(daily),payrollMoney(commission),status,notes||null,Number(actor.sub),id).first();
        if(!updated) return json({success:false,message:"Employee update failed"},500);
        await env.DB.prepare("INSERT INTO payroll_audit(actor_user_id,entity_type,entity_id,action,before_json,after_json) VALUES(?,'employee',?,'updated',?,?)").bind(Number(actor.sub),id,JSON.stringify(before),JSON.stringify(updated)).run();
        return json({success:true,employee:updated});
      }

      if(url.pathname==="/api/admin/payroll/runs"&&request.method==="GET"){
        const actor=await payrollAdmin("pages.payroll.view");
        if(!actor) return json({success:false,message:"Payroll access required"},403);
        const rows=await env.DB.prepare(`SELECT r.id,r.period_month,r.status,r.created_at,COUNT(i.id) AS employee_count,COALESCE(SUM(i.net_salary),0) AS net_payroll,COALESCE(SUM((SELECT COALESCE(SUM(p.amount),0) FROM payroll_payments p WHERE p.payroll_item_id=i.id)),0) AS paid_amount FROM payroll_runs r LEFT JOIN payroll_items i ON i.run_id=r.id GROUP BY r.id ORDER BY r.period_month DESC LIMIT 24`).all();
        return json({success:true,runs:rows.results||[]});
      }

      if(url.pathname==="/api/admin/payroll/runs"&&request.method==="POST"){
        const actor=await payrollAdmin("payroll.manage");
        if(!actor) return json({success:false,message:"Payroll management permission required"},403);
        const body=await readJson(request),month=String(body.period_month||"");
        if(!validPayrollMonth(month)) return json({success:false,message:"Month must use YYYY-MM"},400);
        const existing=await env.DB.prepare("SELECT id,status FROM payroll_runs WHERE period_month=? LIMIT 1").bind(month).first();
        if(existing) return json({success:false,message:"A payroll run already exists for this month"},409);
        const activeCount=await env.DB.prepare("SELECT COUNT(*) AS n FROM payroll_employees WHERE status='active' AND join_date<=date(?||'-01','+1 month','-1 day')").bind(month).first();
        if(!Number(activeCount?.n||0)) return json({success:false,message:"No active payroll employees are eligible for this month"},409);
        const run=await env.DB.prepare("INSERT INTO payroll_runs(period_month,status,created_by) VALUES(?,'draft',?) RETURNING id,period_month,status,created_at").bind(month,Number(actor.sub)).first();
        if(!run) return json({success:false,message:"Payroll run could not be created"},500);
        await env.DB.prepare(`INSERT INTO payroll_items(run_id,employee_id,salary_type,monthly_salary,daily_rate,commission_rate,base_earning,gross_salary,net_salary) SELECT ?,id,salary_type,monthly_salary,daily_rate,commission_rate,CASE WHEN salary_type='monthly' THEN monthly_salary ELSE 0 END,CASE WHEN salary_type='monthly' THEN monthly_salary ELSE 0 END,CASE WHEN salary_type='monthly' THEN monthly_salary ELSE 0 END FROM payroll_employees WHERE status='active' AND join_date<=date(?||'-01','+1 month','-1 day')`).bind(run.id,month).run();
        await env.DB.prepare("INSERT INTO payroll_audit(actor_user_id,entity_type,entity_id,action,after_json) VALUES(?,'run',?,'generated',?)").bind(Number(actor.sub),run.id,JSON.stringify(run)).run();
        return json({success:true,run},201);
      }

      if(payrollRunStatusMatch&&request.method==="PATCH"){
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

      if(payrollItemMatch&&request.method==="GET"){
        const actor=await payrollAdmin("pages.payroll.view");
        if(!actor) return json({success:false,message:"Payroll access required"},403);
        const id=Number(payrollItemMatch[1]);
        if(!Number.isSafeInteger(id)||id<1) return json({success:false,message:"Invalid payroll item ID"},400);
        const item=await env.DB.prepare(`SELECT i.*,e.employee_code,e.full_name,e.job_title,e.phone,e.email,r.period_month,r.status AS run_status,COALESCE((SELECT SUM(p.amount) FROM payroll_payments p WHERE p.payroll_item_id=i.id),0) AS paid_amount,MAX(0,ROUND(i.net_salary-COALESCE((SELECT SUM(p.amount) FROM payroll_payments p WHERE p.payroll_item_id=i.id),0),2)) AS balance_amount FROM payroll_items i JOIN payroll_employees e ON e.id=i.employee_id JOIN payroll_runs r ON r.id=i.run_id WHERE i.id=?`).bind(id).first();
        if(!item) return json({success:false,message:"Payroll item not found"},404);
        const payments=await env.DB.prepare("SELECT id,amount,payment_method,transaction_reference,paid_at,notes FROM payroll_payments WHERE payroll_item_id=? ORDER BY paid_at DESC,id DESC").bind(id).all();
        return json({success:true,item,payments:payments.results||[]});
      }

      if(payrollItemMatch&&request.method==="PATCH"){
        const actor=await payrollAdmin("payroll.manage");
        if(!actor) return json({success:false,message:"Payroll management permission required"},403);
        const id=Number(payrollItemMatch[1]);
        if(!Number.isSafeInteger(id)||id<1) return json({success:false,message:"Invalid payroll item ID"},400);
        const before=await env.DB.prepare("SELECT i.*,r.status AS run_status,COALESCE((SELECT SUM(p.amount) FROM payroll_payments p WHERE p.payroll_item_id=i.id),0) AS paid_amount FROM payroll_items i JOIN payroll_runs r ON r.id=i.run_id WHERE i.id=?").bind(id).first();
        if(!before) return json({success:false,message:"Payroll item not found"},404);
        if(before.run_status!=="draft") return json({success:false,message:"Only draft payroll runs can be edited"},409);
        if(Number(before.paid_amount)>0) return json({success:false,message:"A payroll item with payments cannot be edited"},409);
        const body=await readJson(request);
        const fields=["days_worked","commission_basis","bonus_amount","overtime_hours","overtime_rate","allowance_amount","deduction_amount","advance_deduction"];
        const values={};
        for(const field of fields){values[field]=body[field]===undefined?Number(before[field]||0):Number(body[field]);if(!Number.isFinite(values[field])||values[field]<0||values[field]>100000000) return json({success:false,message:"Invalid non-negative payroll value: "+field},400)}
        const bonusType=body.bonus_type===undefined?before.bonus_type:String(body.bonus_type||"");
        if(bonusType&&!(["annual","eid","festival","monthly","sales","commission","other"].includes(bonusType))) return json({success:false,message:"Invalid bonus type"},400);
        const notes=body.notes===undefined?String(before.notes||""):String(body.notes||"");
        if(notes.length>2000) return json({success:false,message:"Payroll notes are too long"},400);
        let base=0;
        if(before.salary_type==="monthly") base=Number(before.monthly_salary);
        else if(before.salary_type==="daily") base=Number(before.daily_rate)*values.days_worked;
        else if(before.salary_type==="commission") base=values.commission_basis*Number(before.commission_rate)/100;
        const overtime=values.overtime_hours*values.overtime_rate;
        const gross=payrollMoney(base+values.bonus_amount+overtime+values.allowance_amount);
        const net=payrollMoney(gross-values.deduction_amount-values.advance_deduction);
        if(![base,overtime,gross,net].every(Number.isFinite)||net<0) return json({success:false,message:"Net salary cannot be negative; check deductions"},400);
        const updated=await env.DB.prepare(`UPDATE payroll_items SET days_worked=?,commission_basis=?,base_earning=?,bonus_type=?,bonus_amount=?,overtime_hours=?,overtime_rate=?,overtime_amount=?,allowance_amount=?,deduction_amount=?,advance_deduction=?,gross_salary=?,net_salary=?,notes=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND run_id IN (SELECT id FROM payroll_runs WHERE status='draft') AND NOT EXISTS(SELECT 1 FROM payroll_payments WHERE payroll_item_id=?) RETURNING *`).bind(values.days_worked,values.commission_basis,payrollMoney(base),bonusType||null,values.bonus_amount,values.overtime_hours,values.overtime_rate,payrollMoney(overtime),values.allowance_amount,values.deduction_amount,values.advance_deduction,gross,net,notes||null,id,id).first();
        if(!updated) return json({success:false,message:"Payroll item changed or is no longer editable"},409);
        await env.DB.prepare("INSERT INTO payroll_audit(actor_user_id,entity_type,entity_id,action,before_json,after_json) VALUES(?,'item',?,'updated',?,?)").bind(Number(actor.sub),id,JSON.stringify(before),JSON.stringify(updated)).run();
        return json({success:true,item:updated});
      }

      if(payrollPaymentMatch&&request.method==="POST"){
        const actor=await payrollAdmin("payroll.manage");
        if(!actor) return json({success:false,message:"Payroll management permission required"},403);
        const itemId=Number(payrollPaymentMatch[1]);
        if(!Number.isSafeInteger(itemId)||itemId<1) return json({success:false,message:"Invalid payroll item ID"},400);
        const body=await readJson(request),amount=payrollMoney(Number(body.amount)),method=String(body.payment_method||""),reference=String(body.transaction_reference||"").trim(),notes=String(body.notes||"").trim();
        if(body.confirm_payment!==true) return json({success:false,message:"Confirm that the payment was actually made"},400);
        if(!Number.isFinite(amount)||amount<=0||amount>100000000||!(["cash","bank_transfer","bkash","nagad","rocket"].includes(method))||!reference||reference.length>160||notes.length>1000) return json({success:false,message:"Valid amount, payment method and transaction reference are required"},400);
        const item=await env.DB.prepare(`SELECT i.id,i.net_salary,r.status AS run_status,COALESCE((SELECT SUM(p.amount) FROM payroll_payments p WHERE p.payroll_item_id=i.id),0) AS paid_amount FROM payroll_items i JOIN payroll_runs r ON r.id=i.run_id WHERE i.id=?`).bind(itemId).first();
        if(!item) return json({success:false,message:"Payroll item not found"},404);
        if(item.run_status==="closed") return json({success:false,message:"Closed payroll runs cannot receive payments"},409);
        const balance=payrollMoney(Number(item.net_salary)-Number(item.paid_amount));
        if(amount>balance+0.0001) return json({success:false,message:"Payment exceeds the outstanding balance"},400);
        const duplicate=await env.DB.prepare("SELECT id FROM payroll_payments WHERE transaction_reference=? LIMIT 1").bind(reference).first();
        if(duplicate) return json({success:false,message:"This transaction reference is already recorded"},409);
        const payment=await env.DB.prepare("INSERT INTO payroll_payments(payroll_item_id,amount,payment_method,transaction_reference,paid_by,notes) VALUES(?,?,?,?,?,?) RETURNING id,payroll_item_id,amount,payment_method,transaction_reference,paid_at,paid_by,notes,expense_id").bind(itemId,amount,method,reference,Number(actor.sub),notes||null).first();
        if(!payment) return json({success:false,message:"Payroll payment could not be recorded"},500);
        const saved=await env.DB.prepare("SELECT id,payroll_item_id,amount,payment_method,transaction_reference,paid_at,paid_by,notes,expense_id FROM payroll_payments WHERE id=?").bind(payment.id).first();
        await env.DB.prepare("INSERT INTO payroll_audit(actor_user_id,entity_type,entity_id,action,after_json) VALUES(?,'payment',?,'recorded',?)").bind(Number(actor.sub),payment.id,JSON.stringify(saved||payment)).run();
        return json({success:true,payment:saved||payment});
      }

      // STAFF HISTORY: staff account audit records, newest first.
      if(url.pathname==="/api/admin/staff-history"&&request.method==="GET"){
  const actor=await readAuthToken();
  if(!actor||actor.role!=="admin"||!(await isAdmin("staff.history.view")))return json({success:false,message:"Staff History permission required"},403);
  const limit=Math.max(1,Math.min(500,Number(url.searchParams.get("limit")||500)));
  const labels="WITH admin_labels AS (SELECT a.user_id,a.admin_type,a.created_at,CASE WHEN a.admin_type='super_admin' THEN 'Super Admin' ELSE 'Additional Admin '||(SELECT COUNT(*) FROM admin_access n WHERE n.admin_type='additional_admin' AND (n.created_at<a.created_at OR (n.created_at=a.created_at AND n.user_id<=a.user_id))) END AS label FROM admin_access a) ";
  const workforce=await env.DB.prepare("SELECT id,'workforce' AS source,actor_type,actor_id,actor_label,subject_type,subject_id,subject_label,subject_role,action,before_json,after_json,metadata_json,occurred_at FROM workforce_audit_events ORDER BY occurred_at DESC,id DESC LIMIT ?").bind(limit).all();
  const staffSql=labels+"SELECT e.id,'staff_account_audit_events' AS source,'admin' AS actor_type,e.actor_admin_id AS actor_id,COALESCE(al.label,u.name,'Admin') AS actor_label,'staff' AS subject_type,e.staff_id AS subject_id,s.full_name AS subject_label,s.job_role AS subject_role,e.action,e.before_json,e.after_json,NULL AS metadata_json,e.occurred_at FROM staff_account_audit_events e JOIN staff_accounts s ON s.id=e.staff_id LEFT JOIN users u ON u.id=e.actor_admin_id LEFT JOIN admin_labels al ON al.user_id=e.actor_admin_id ORDER BY e.occurred_at DESC,e.id DESC LIMIT ?";
  const staff=await env.DB.prepare(staffSql).bind(limit).all();
  const adminSql=labels+"SELECT l.id,'admin_audit_log' AS source,'admin' AS actor_type,l.performed_by AS actor_id,COALESCE(pa.label,p.name,'Admin') AS actor_label,'admin' AS subject_type,COALESCE(l.target_user_id,l.performed_by) AS subject_id,COALESCE(ta.label,t.name,pa.label,p.name,'Admin') AS subject_label,COALESCE(ta.admin_type,pa.admin_type,'admin') AS subject_role,l.action,l.before_json,l.after_json,NULL AS metadata_json,l.created_at AS occurred_at FROM admin_audit_log l LEFT JOIN users p ON p.id=l.performed_by LEFT JOIN users t ON t.id=l.target_user_id LEFT JOIN admin_labels pa ON pa.user_id=l.performed_by LEFT JOIN admin_labels ta ON ta.user_id=l.target_user_id WHERE l.target_user_id IS NULL OR ta.user_id IS NOT NULL ORDER BY l.created_at DESC,l.id DESC LIMIT ?";
  const admins=await env.DB.prepare(adminSql).bind(limit).all();
  const legacySql=labels+"SELECT l.id,'admin_audit_logs' AS source,'admin' AS actor_type,l.actor_admin_id AS actor_id,COALESCE(pa.label,p.name,'Admin') AS actor_label,'admin' AS subject_type,COALESCE(l.target_admin_id,l.actor_admin_id) AS subject_id,COALESCE(ta.label,t.name,pa.label,p.name,'Admin') AS subject_label,COALESCE(ta.admin_type,pa.admin_type,'admin') AS subject_role,l.action,NULL AS before_json,l.details_json AS after_json,NULL AS metadata_json,l.created_at AS occurred_at FROM admin_audit_logs l LEFT JOIN users p ON p.id=l.actor_admin_id LEFT JOIN users t ON t.id=l.target_admin_id LEFT JOIN admin_labels pa ON pa.user_id=l.actor_admin_id LEFT JOIN admin_labels ta ON ta.user_id=l.target_admin_id WHERE l.target_admin_id IS NULL OR ta.user_id IS NOT NULL ORDER BY l.created_at DESC,l.id DESC LIMIT ?";
  const legacyAdmins=await env.DB.prepare(legacySql).bind(limit).all();
  const superSql=labels+"SELECT a.user_id AS id,'admin_registration' AS source,'system' AS actor_type,NULL AS actor_id,'System' AS actor_label,'admin' AS subject_type,a.user_id AS subject_id,al.label AS subject_label,'super_admin' AS subject_role,'registered' AS action,NULL AS before_json,json_object('admin_type','super_admin') AS after_json,NULL AS metadata_json,a.created_at AS occurred_at FROM admin_access a JOIN admin_labels al ON al.user_id=a.user_id WHERE a.admin_type='super_admin' AND NOT EXISTS(SELECT 1 FROM admin_audit_log l WHERE l.target_user_id=a.user_id AND lower(l.action) LIKE '%created%')";
  const superRegistrations=await env.DB.prepare(superSql).all();
  const roleRows=await env.DB.prepare("SELECT DISTINCT job_role FROM staff_accounts WHERE job_role IS NOT NULL AND TRIM(job_role)<>'' ORDER BY job_role").all();
  const raw=[...(workforce.results||[]),...(staff.results||[]),...(admins.results||[]),...(legacyAdmins.results||[]),...(superRegistrations.results||[])];
  const history=raw.map(row=>{
    let after={};try{after=JSON.parse(row.after_json||"{}")}catch(_){}
    let status=row.status||after.account_status||(after.is_active!==undefined?(after.is_active?"active":"disabled"):null);
    if(!status&&row.action==="login")status="active";
    if(!status&&(row.action==="logout"||row.action==="logout_all"))status="logged_out";
    if(!status&&row.action==="team_assignment_created")status="assigned";
    if(!status&&row.action==="team_assignment_removed")status="unassigned";
    return {...row,status};
  }).sort((a,b)=>String(b.occurred_at||"").localeCompare(String(a.occurred_at||""))).slice(0,limit);
  return json({success:true,history,roles:(roleRows.results||[]).map(x=>x.job_role),admin_roles:["Super Admin","Additional Admin"]});
}

// EMPLOYEE WORK MANAGEMENT: assigned tasks, campaign proposals and content submissions.
      if(url.pathname==="/api/staff/work-items"&&request.method==="GET"){
        const auth=await readAuthToken();
        if(!auth||auth.role!=="staff")return json({success:false,message:"Staff login required"},401);
        const staff=await env.DB.prepare("SELECT id,job_role FROM staff_accounts WHERE id=? AND account_status='active'").bind(Number(auth.sub)).first();
        if(!staff)return json({success:false,message:"à¦¸à¦•à§à¦°à¦¿à§Ÿ à¦•à¦°à§à¦®à§€ à¦…à§à¦¯à¦¾à¦•à¦¾à¦‰à¦¨à§à¦Ÿ à¦ªà§à¦°à§Ÿà§‹à¦œà¦¨"},403);
        const type=String(url.searchParams.get("type")||"");
        if(type&&!["task","campaign","content"].includes(type))return json({success:false,message:"à¦¸à¦ à¦¿à¦• à¦•à¦¾à¦œà§‡à¦° à¦§à¦°à¦¨ à¦¨à¦¿à¦°à§à¦¬à¦¾à¦šà¦¨ à¦•à¦°à§à¦¨"},400);
        const rows=await env.DB.prepare("SELECT w.id,w.item_type,w.title,w.description,w.assigned_staff_id,w.created_by_staff_id,CASE WHEN w.assigned_staff_id=? THEN 1 ELSE 0 END AS is_mine,CASE WHEN w.created_by_staff_id=? THEN 1 ELSE 0 END AS is_created_by_me,w.status,w.priority,w.due_at,w.review_note,w.created_at,w.updated_at,w.submitted_at,w.reviewed_at,COALESCE(a.full_name,'') AS assigned_name,COALESCE(c.full_name,'') AS creator_name FROM staff_work_items w LEFT JOIN staff_accounts a ON a.id=w.assigned_staff_id LEFT JOIN staff_accounts c ON c.id=w.created_by_staff_id WHERE (w.assigned_staff_id=? OR w.created_by_staff_id=? OR EXISTS(SELECT 1 FROM staff_team_assignments ta WHERE ta.manager_staff_id=? AND ta.member_staff_id=w.assigned_staff_id)) AND (?='' OR w.item_type=?) ORDER BY CASE w.status WHEN 'assigned' THEN 0 WHEN 'in_progress' THEN 1 WHEN 'submitted' THEN 2 WHEN 'blocked' THEN 3 ELSE 4 END,w.due_at IS NULL,w.due_at,w.id DESC LIMIT 100").bind(Number(auth.sub),Number(auth.sub),Number(auth.sub),Number(auth.sub),Number(auth.sub),type,type).all();
        const counts=await env.DB.prepare("SELECT status,COUNT(*) AS total FROM staff_work_items WHERE assigned_staff_id=? OR created_by_staff_id=? GROUP BY status").bind(Number(auth.sub),Number(auth.sub)).all();
        return json({success:true,items:rows.results||[],counts:counts.results||[],staff_role:staff.job_role});
      }
      if(url.pathname==="/api/staff/team-work-items"&&request.method==="POST"){
        const auth=await readAuthToken();
        if(!auth||auth.role!=="staff")return json({success:false,message:"Staff login required"},401);
        const manager=await env.DB.prepare("SELECT id,job_role FROM staff_accounts WHERE id=? AND account_status='active'").bind(Number(auth.sub)).first();
        if(!manager||!["manager","assistant_manager","hr_manager","marketing_manager","assistant_marketing_manager","operations_manager","accounts_manager","staff_supervisor","transport_manager","sales_manager","sales_supervisor"].includes(manager.job_role))return json({success:false,message:"à¦à¦‡ à¦ªà¦¦à§‡ à¦Ÿà¦¿à¦®à¦•à§‡ à¦•à¦¾à¦œ à¦¬à¦°à¦¾à¦¦à§à¦¦à§‡à¦° à¦…à¦¨à§à¦®à¦¤à¦¿ à¦¨à§‡à¦‡"},403);
        const grant=await env.DB.prepare("SELECT 1 AS ok FROM staff_access_grants WHERE staff_id=? AND permission_key='team.members.view'").bind(Number(auth.sub)).first();
        if(!grant)return json({success:false,message:"à¦Ÿà¦¿à¦®à§‡ à¦•à¦¾à¦œ à¦¬à¦°à¦¾à¦¦à§à¦¦à§‡à¦° à¦…à¦¨à§à¦®à¦¤à¦¿ à¦¨à§‡à¦‡"},403);
        const body=await readJson(request),assignee=Number(body.assigned_staff_id),title=String(body.title||"").trim(),description=String(body.description||"").trim(),priority=String(body.priority||"normal"),dueAt=body.due_at?String(body.due_at):null;
        if(!assignee||title.length<3||title.length>160||description.length>5000||!["low","normal","high","urgent"].includes(priority))return json({success:false,message:"à¦•à¦°à§à¦®à§€, à§©-à§§à§¬à§¦ à¦…à¦•à§à¦·à¦°à§‡à¦° à¦¶à¦¿à¦°à§‹à¦¨à¦¾à¦® à¦“ à¦¬à§ˆà¦§ à¦…à¦—à§à¦°à¦¾à¦§à¦¿à¦•à¦¾à¦° à¦¦à¦¿à¦¨"},400);
        const member=await env.DB.prepare("SELECT s.id FROM staff_team_assignments a JOIN staff_accounts s ON s.id=a.member_staff_id WHERE a.manager_staff_id=? AND a.member_staff_id=? AND s.account_status='active'").bind(Number(auth.sub),assignee).first();
        if(!member)return json({success:false,message:"à¦¶à§à¦§à§ à¦†à¦ªà¦¨à¦¾à¦° à¦¸à¦•à§à¦°à¦¿à§Ÿ à¦Ÿà¦¿à¦®à§‡à¦° à¦•à¦°à§à¦®à§€à¦•à§‡à¦‡ à¦•à¦¾à¦œ à¦¦à¦¿à¦¤à§‡ à¦ªà¦¾à¦°à¦¬à§‡à¦¨"},403);
        const item=await env.DB.prepare("INSERT INTO staff_work_items(item_type,title,description,assigned_staff_id,created_by_staff_id,status,priority,due_at) VALUES('task',?,?,?,?, 'assigned',?,?) RETURNING id,item_type,title,description,assigned_staff_id,status,priority,due_at,created_at").bind(title,description,assignee,Number(auth.sub),priority,dueAt).first();
        await env.DB.prepare("INSERT INTO staff_work_item_events(work_item_id,actor_role,actor_id,event_type,details_json) VALUES(?,'staff',?,'assigned',?)").bind(item.id,Number(auth.sub),JSON.stringify({assigned_staff_id:assignee,manager_role:manager.job_role})).run();
        return json({success:true,message:"à¦†à¦ªà¦¨à¦¾à¦° à¦Ÿà¦¿à¦®à§‡à¦° à¦•à¦°à§à¦®à§€à¦•à§‡ à¦•à¦¾à¦œ à¦¬à¦°à¦¾à¦¦à§à¦¦ à¦•à¦°à¦¾ à¦¹à§Ÿà§‡à¦›à§‡",item},201);
      }
      if(url.pathname==="/api/staff/work-items"&&request.method==="POST"){
        const auth=await readAuthToken();
        if(!auth||auth.role!=="staff")return json({success:false,message:"Staff login required"},401);
        const staff=await env.DB.prepare("SELECT id,job_role FROM staff_accounts WHERE id=? AND account_status='active'").bind(Number(auth.sub)).first();
        if(!staff)return json({success:false,message:"à¦¸à¦•à§à¦°à¦¿à§Ÿ à¦•à¦°à§à¦®à§€ à¦…à§à¦¯à¦¾à¦•à¦¾à¦‰à¦¨à§à¦Ÿ à¦ªà§à¦°à§Ÿà§‹à¦œà¦¨"},403);
        if(!["marketing_manager","assistant_marketing_manager","marketing_assistant"].includes(staff.job_role))return json({success:false,message:"Campaign/Content à¦ªà§à¦°à¦¸à§à¦¤à¦¾à¦¬ à¦¤à§ˆà¦°à¦¿à¦° à¦…à¦¨à§à¦®à¦¤à¦¿ à¦¨à§‡à¦‡"},403);
        const body=await readJson(request),type=String(body.item_type||""),title=String(body.title||"").trim(),description=String(body.description||"").trim();
        if(!["campaign","content"].includes(type)||title.length<3||title.length>160||description.length>5000)return json({success:false,message:"Campaign/Content à¦§à¦°à¦¨, à§©-à§§à§¬à§¦ à¦…à¦•à§à¦·à¦°à§‡à¦° à¦¶à¦¿à¦°à§‹à¦¨à¦¾à¦® à¦à¦¬à¦‚ à§«à§¦à§¦à§¦ à¦…à¦•à§à¦·à¦°à§‡à¦° à¦®à¦§à§à¦¯à§‡ à¦¬à¦¿à¦¬à¦°à¦£ à¦¦à¦¿à¦¨"},400);
        const item=await env.DB.prepare("INSERT INTO staff_work_items(item_type,title,description,assigned_staff_id,created_by_staff_id,status,priority,submitted_at) VALUES(?,?,?,?,?,'submitted','normal',CURRENT_TIMESTAMP) RETURNING id,item_type,title,description,status,priority,created_at,submitted_at").bind(type,title,description,Number(auth.sub),Number(auth.sub)).first();
        await env.DB.prepare("INSERT INTO staff_work_item_events(work_item_id,actor_role,actor_id,event_type,details_json) VALUES(?,'staff',?,'submitted',?)").bind(item.id,Number(auth.sub),JSON.stringify({item_type:type})).run();
        return json({success:true,message:type==="campaign"?"Campaign à¦ªà§à¦°à¦¸à§à¦¤à¦¾à¦¬ Admin-à¦à¦° à¦ªà¦°à§à¦¯à¦¾à¦²à§‹à¦šà¦¨à¦¾à§Ÿ à¦ªà¦¾à¦ à¦¾à¦¨à§‹ à¦¹à§Ÿà§‡à¦›à§‡":"Content/Promotion à¦ªà§à¦°à¦¸à§à¦¤à¦¾à¦¬ Admin-à¦à¦° à¦ªà¦°à§à¦¯à¦¾à¦²à§‹à¦šà¦¨à¦¾à§Ÿ à¦ªà¦¾à¦ à¦¾à¦¨à§‹ à¦¹à§Ÿà§‡à¦›à§‡",item},201);
      }
      const managerWorkItemMatch=url.pathname.match(/^\/api\/staff\/team-work-items\/(\d+)$/);
      if(managerWorkItemMatch&&request.method==="PATCH"){
        const auth=await readAuthToken();
        if(!auth||auth.role!=="staff")return json({success:false,message:"Staff login required"},401);
        const reviewer=await env.DB.prepare("SELECT job_role FROM staff_accounts WHERE id=? AND account_status='active'").bind(Number(auth.sub)).first();
        if(!reviewer||!["manager","assistant_manager","hr_manager","marketing_manager","assistant_marketing_manager","operations_manager","accounts_manager","staff_supervisor","transport_manager","sales_manager","sales_supervisor"].includes(reviewer.job_role))return json({success:false,message:"à¦à¦‡ à¦ªà¦¦à§‡ à¦Ÿà¦¿à¦®à§‡à¦° à¦•à¦¾à¦œ à¦ªà¦°à§à¦¯à¦¾à¦²à§‹à¦šà¦¨à¦¾à¦° à¦…à¦¨à§à¦®à¦¤à¦¿ à¦¨à§‡à¦‡"},403);
        const grant=await env.DB.prepare("SELECT 1 AS ok FROM staff_access_grants WHERE staff_id=? AND permission_key='team.members.view'").bind(Number(auth.sub)).first();
        if(!grant)return json({success:false,message:"à¦Ÿà¦¿à¦®à§‡à¦° à¦•à¦¾à¦œ à¦ªà¦°à§à¦¯à¦¾à¦²à§‹à¦šà¦¨à¦¾à¦° à¦…à¦¨à§à¦®à¦¤à¦¿ à¦¨à§‡à¦‡"},403);
        const id=Number(managerWorkItemMatch[1]),body=await readJson(request),status=String(body.status||""),note=String(body.review_note||"").trim();
        if(!["approved","rejected"].includes(status)||note.length>2000)return json({success:false,message:"à¦¸à¦ à¦¿à¦• Review Status à¦“ à§¨à§¦à§¦à§¦ à¦…à¦•à§à¦·à¦°à§‡à¦° à¦®à¦§à§à¦¯à§‡ à¦¨à§‹à¦Ÿ à¦¦à¦¿à¦¨"},400);
        const item=await env.DB.prepare("SELECT w.id,w.status FROM staff_work_items w JOIN staff_team_assignments a ON a.member_staff_id=w.assigned_staff_id WHERE w.id=? AND a.manager_staff_id=? AND w.created_by_staff_id=? AND w.item_type='task'").bind(id,Number(auth.sub),Number(auth.sub)).first();
        if(!item)return json({success:false,message:"à¦†à¦ªà¦¨à¦¾à¦° à¦¬à¦°à¦¾à¦¦à§à¦¦ à¦•à¦°à¦¾ à¦Ÿà¦¿à¦®à§‡à¦° à¦•à¦¾à¦œ à¦ªà¦¾à¦“à§Ÿà¦¾ à¦¯à¦¾à§Ÿà¦¨à¦¿"},404);
        if(["approved","rejected"].includes(item.status))return json({success:false,message:"à¦à¦‡ à¦•à¦¾à¦œ à¦‡à¦¤à¦¿à¦®à¦§à§à¦¯à§‡ à¦ªà¦°à§à¦¯à¦¾à¦²à§‹à¦šà¦¨à¦¾ à¦•à¦°à¦¾ à¦¹à§Ÿà§‡à¦›à§‡"},409);
        await env.DB.prepare("UPDATE staff_work_items SET status=?,review_note=?,updated_at=CURRENT_TIMESTAMP,reviewed_at=CURRENT_TIMESTAMP,reviewed_by=NULL WHERE id=?").bind(status,note,id).run();
        await env.DB.prepare("INSERT INTO staff_work_item_events(work_item_id,actor_role,actor_id,event_type,details_json) VALUES(?,'staff',?,?,?)").bind(id,Number(auth.sub),status,JSON.stringify({previous_status:item.status,review_note:note})).run();
        return json({success:true,message:"à¦Ÿà¦¿à¦®à§‡à¦° à¦•à¦¾à¦œ à¦ªà¦°à§à¦¯à¦¾à¦²à§‹à¦šà¦¨à¦¾ à¦¸à¦®à§à¦ªà¦¨à§à¦¨ à¦¹à§Ÿà§‡à¦›à§‡"});
      }
      const staffWorkItemMatch=url.pathname.match(/^\/api\/staff\/work-items\/(\d+)$/);
      if(staffWorkItemMatch&&request.method==="PATCH"){
        const auth=await readAuthToken();
        if(!auth||auth.role!=="staff")return json({success:false,message:"Staff login required"},401);
        const id=Number(staffWorkItemMatch[1]),body=await readJson(request),status=String(body.status||"");
        if(!["in_progress","submitted","blocked"].includes(status))return json({success:false,message:"à¦…à¦¨à§à¦®à§‹à¦¦à¦¿à¦¤ à¦•à¦¾à¦œà§‡à¦° à¦…à¦¬à¦¸à§à¦¥à¦¾ à¦¨à¦¿à¦°à§à¦¬à¦¾à¦šà¦¨ à¦•à¦°à§à¦¨"},400);
        const item=await env.DB.prepare("SELECT id,item_type,status FROM staff_work_items WHERE id=? AND assigned_staff_id=?").bind(id,Number(auth.sub)).first();
        if(!item)return json({success:false,message:"à¦†à¦ªà¦¨à¦¾à¦° à¦¬à¦°à¦¾à¦¦à§à¦¦à¦•à§ƒà¦¤ à¦•à¦¾à¦œ à¦ªà¦¾à¦“à§Ÿà¦¾ à¦¯à¦¾à§Ÿà¦¨à¦¿"},404);
        if(["approved","rejected"].includes(item.status))return json({success:false,message:"à¦ªà¦°à§à¦¯à¦¾à¦²à§‹à¦šà¦¨à¦¾ à¦¸à¦®à§à¦ªà¦¨à§à¦¨ à¦•à¦¾à¦œ à¦ªà¦°à¦¿à¦¬à¦°à§à¦¤à¦¨ à¦•à¦°à¦¾ à¦¯à¦¾à¦¬à§‡ à¦¨à¦¾"},409);
        await env.DB.prepare("UPDATE staff_work_items SET status=?,updated_at=CURRENT_TIMESTAMP,submitted_at=CASE WHEN ?='submitted' THEN CURRENT_TIMESTAMP ELSE submitted_at END WHERE id=?").bind(status,status,id).run();
        await env.DB.prepare("INSERT INTO staff_work_item_events(work_item_id,actor_role,actor_id,event_type,details_json) VALUES(?,'staff',?,?,?)").bind(id,Number(auth.sub),status,JSON.stringify({previous_status:item.status})).run();
        return json({success:true,message:"à¦•à¦¾à¦œà§‡à¦° à¦…à¦—à§à¦°à¦—à¦¤à¦¿ à¦†à¦ªà¦¡à§‡à¦Ÿ à¦¹à§Ÿà§‡à¦›à§‡"});
      }
      if(url.pathname==="/api/admin/staff-work-items"&&request.method==="GET"){
        const auth=await readAuthToken();
        if(!auth||auth.role!=="admin"||!(await isAdmin("accounts.manage")))return json({success:false,message:"Admin permission required"},403);
        const type=String(url.searchParams.get("type")||""),status=String(url.searchParams.get("status")||""),role=String(url.searchParams.get("role")||"");
        if(type&&!["task","campaign","content"].includes(type))return json({success:false,message:"à¦¸à¦ à¦¿à¦• à¦•à¦¾à¦œà§‡à¦° à¦§à¦°à¦¨ à¦¨à¦¿à¦°à§à¦¬à¦¾à¦šà¦¨ à¦•à¦°à§à¦¨"},400);
        const rows=await env.DB.prepare("SELECT w.id,w.item_type,w.title,w.description,w.status,w.priority,w.due_at,w.review_note,w.created_at,w.updated_at,w.submitted_at,w.reviewed_at,w.assigned_staff_id,a.full_name AS assigned_name,a.job_role AS assigned_role,COALESCE(c.full_name,'') AS creator_name FROM staff_work_items w LEFT JOIN staff_accounts a ON a.id=w.assigned_staff_id LEFT JOIN staff_accounts c ON c.id=w.created_by_staff_id WHERE (?='' OR w.item_type=?) AND (?='' OR w.status=?) AND (?='' OR a.job_role=?) ORDER BY CASE w.status WHEN 'submitted' THEN 0 WHEN 'assigned' THEN 1 WHEN 'in_progress' THEN 2 ELSE 3 END,w.due_at IS NULL,w.due_at,w.id DESC LIMIT 200").bind(type,type,status,status,role,role).all();
        const staff=await env.DB.prepare("SELECT id,full_name,job_role FROM staff_accounts WHERE account_status='active' AND (?='' OR job_role=?) ORDER BY full_name").bind(role,role).all();
        return json({success:true,items:rows.results||[],staff:staff.results||[]});
      }
      if(url.pathname==="/api/admin/staff-work-items"&&request.method==="POST"){
        const auth=await readAuthToken();
        if(!auth||auth.role!=="admin"||!(await isAdmin("accounts.manage")))return json({success:false,message:"Admin permission required"},403);
        const body=await readJson(request),type=String(body.item_type||"task"),title=String(body.title||"").trim(),description=String(body.description||"").trim(),assignee=Number(body.assigned_staff_id),priority=String(body.priority||"normal"),dueAt=body.due_at?String(body.due_at):null;
        if(!["task","campaign","content"].includes(type)||title.length<3||title.length>160||description.length>5000||!["low","normal","high","urgent"].includes(priority)||!assignee)return json({success:false,message:"à¦•à¦¾à¦œà§‡à¦° à¦§à¦°à¦¨, à¦¶à¦¿à¦°à§‹à¦¨à¦¾à¦®, à¦…à¦—à§à¦°à¦¾à¦§à¦¿à¦•à¦¾à¦° à¦“ à¦•à¦°à§à¦®à§€ à¦¨à¦¿à¦°à§à¦¬à¦¾à¦šà¦¨ à¦•à¦°à§à¦¨"},400);
        const staff=await env.DB.prepare("SELECT id FROM staff_accounts WHERE id=? AND account_status='active'").bind(assignee).first();
        if(!staff)return json({success:false,message:"à¦¸à¦•à§à¦°à¦¿à§Ÿ à¦•à¦°à§à¦®à§€ à¦ªà¦¾à¦“à§Ÿà¦¾ à¦¯à¦¾à§Ÿà¦¨à¦¿"},404);
        const item=await env.DB.prepare("INSERT INTO staff_work_items(item_type,title,description,assigned_staff_id,created_by_admin_id,status,priority,due_at) VALUES(?,?,?,?,?,'assigned',?,?) RETURNING id,item_type,title,description,status,priority,due_at,created_at").bind(type,title,description,assignee,Number(auth.sub),priority,dueAt).first();
        await env.DB.prepare("INSERT INTO staff_work_item_events(work_item_id,actor_role,actor_id,event_type,details_json) VALUES(?,'admin',?,'assigned',?)").bind(item.id,Number(auth.sub),JSON.stringify({assigned_staff_id:assignee,item_type:type})).run();
        return json({success:true,message:"à¦•à¦°à§à¦®à§€à¦•à§‡ à¦•à¦¾à¦œ à¦¬à¦°à¦¾à¦¦à§à¦¦ à¦•à¦°à¦¾ à¦¹à§Ÿà§‡à¦›à§‡",item},201);
      }
      const adminWorkItemMatch=url.pathname.match(/^\/api\/admin\/staff-work-items\/(\d+)$/);
      if(adminWorkItemMatch&&request.method==="PATCH"){
        const auth=await readAuthToken();
        if(!auth||auth.role!=="admin"||!(await isAdmin("accounts.manage")))return json({success:false,message:"Admin permission required"},403);
        const id=Number(adminWorkItemMatch[1]),body=await readJson(request),status=String(body.status||""),note=String(body.review_note||"").trim();
        if(!["approved","rejected","assigned","in_progress","blocked"].includes(status)||note.length>2000)return json({success:false,message:"à¦¸à¦ à¦¿à¦• Review Status à¦“ à§¨à§¦à§¦à§¦ à¦…à¦•à§à¦·à¦°à§‡à¦° à¦®à¦§à§à¦¯à§‡ à¦¨à§‹à¦Ÿ à¦¦à¦¿à¦¨"},400);
        const current=await env.DB.prepare("SELECT id,status FROM staff_work_items WHERE id=?").bind(id).first();
        if(!current)return json({success:false,message:"à¦•à¦¾à¦œ à¦ªà¦¾à¦“à§Ÿà¦¾ à¦¯à¦¾à§Ÿà¦¨à¦¿"},404);
        await env.DB.prepare("UPDATE staff_work_items SET status=?,review_note=?,updated_at=CURRENT_TIMESTAMP,reviewed_at=CASE WHEN ? IN ('approved','rejected') THEN CURRENT_TIMESTAMP ELSE reviewed_at END,reviewed_by=CASE WHEN ? IN ('approved','rejected') THEN ? ELSE reviewed_by END WHERE id=?").bind(status,note,status,status,Number(auth.sub),id).run();
        await env.DB.prepare("INSERT INTO staff_work_item_events(work_item_id,actor_role,actor_id,event_type,details_json) VALUES(?,'admin',?,?,?)").bind(id,Number(auth.sub),status,JSON.stringify({previous_status:current.status,review_note:note})).run();
        return json({success:true,message:"à¦•à¦¾à¦œà§‡à¦° à¦…à¦¬à¦¸à§à¦¥à¦¾ à¦“ Admin Review à¦†à¦ªà¦¡à§‡à¦Ÿ à¦¹à§Ÿà§‡à¦›à§‡"});
      }

      if(url.pathname==="/api/staff/access-requests"&&request.method==="GET"){
        const auth=await readAuthToken();
        if(!auth||auth.role!=="staff")return json({success:false,message:"Staff login required"},401);
        const requests=await env.DB.prepare("SELECT id,requested_permissions_json,status,created_at,reviewed_at FROM staff_access_requests WHERE staff_id=? ORDER BY id DESC LIMIT 20").bind(Number(auth.sub)).all();
        const grants=await env.DB.prepare("SELECT permission_key,created_at FROM staff_access_grants WHERE staff_id=? ORDER BY permission_key").bind(Number(auth.sub)).all();
        return json({success:true,requests:requests.results||[],grants:grants.results||[]});
      }
      if(url.pathname==="/api/staff/access-requests"&&request.method==="POST"){
        const auth=await readAuthToken();
        if(!auth||auth.role!=="staff")return json({success:false,message:"Staff login required"},401);
        const requester=await env.DB.prepare("SELECT job_role FROM staff_accounts WHERE id=? AND account_status='active'").bind(Number(auth.sub)).first();
        if(!requester)return json({success:false,message:"à¦¸à¦•à§à¦°à¦¿à§Ÿ à¦•à¦°à§à¦®à§€ à¦…à§à¦¯à¦¾à¦•à¦¾à¦‰à¦¨à§à¦Ÿ à¦ªà§à¦°à§Ÿà§‹à¦œà¦¨"},403);
        const body=await readJson(request),requested=Array.isArray(body.permissions)?[...new Set(body.permissions.map(x=>String(x)))]:[];
        if(!requested.length||requested.length>Object.keys(STAFF_REQUESTABLE_PERMISSIONS).length||requested.some(x=>!Object.hasOwn(STAFF_REQUESTABLE_PERMISSIONS,x)))return json({success:false,message:"à¦¬à§ˆà¦§ Access à¦¨à¦¿à¦°à§à¦¬à¦¾à¦šà¦¨ à¦•à¦°à§à¦¨"},400);
        const pending=await env.DB.prepare("SELECT id FROM staff_access_requests WHERE staff_id=? AND status='pending' LIMIT 1").bind(Number(auth.sub)).first();
        if(pending)return json({success:false,message:"à¦†à¦ªà¦¨à¦¾à¦° à¦à¦•à¦Ÿà¦¿ Access Request à¦à¦–à¦¨à§‹ à¦…à¦ªà§‡à¦•à§à¦·à¦®à¦¾à¦£ à¦†à¦›à§‡"},409);
        const existing=await env.DB.prepare("SELECT permission_key FROM staff_access_grants WHERE staff_id=?").bind(Number(auth.sub)).all();
        const already=new Set((existing.results||[]).map(x=>x.permission_key));
        const newPermissions=requested.filter(x=>!already.has(x));
        if(!newPermissions.length)return json({success:false,message:"à¦¨à¦¿à¦°à§à¦¬à¦¾à¦šà¦¿à¦¤ Access à¦‡à¦¤à§‹à¦®à¦§à§à¦¯à§‡ à¦¦à§‡à¦“à§Ÿà¦¾ à¦†à¦›à§‡"},409);
        const result=await env.DB.prepare("INSERT INTO staff_access_requests(staff_id,requested_permissions_json,status) VALUES(?,?,'pending') RETURNING id,requested_permissions_json,status,created_at").bind(Number(auth.sub),JSON.stringify(newPermissions)).first();
        return json({success:true,message:"Access Request Admin-à¦à¦° à¦•à¦¾à¦›à§‡ à¦ªà¦¾à¦ à¦¾à¦¨à§‹ à¦¹à§Ÿà§‡à¦›à§‡",request:result},201);
      }
      if(url.pathname==="/api/staff/team"&&request.method==="GET"){
        const auth=await readAuthToken();
        if(!auth||auth.role!=="staff")return json({success:false,message:"Staff login required"},401);
        const grants=await env.DB.prepare("SELECT permission_key FROM staff_access_grants WHERE staff_id=? AND permission_key IN ('team.members.view','team.history.view')").bind(Number(auth.sub)).all();
        if(!(grants.results||[]).length)return json({success:false,message:"Admin-à¦à¦° à¦…à¦¨à§à¦®à¦¤à¦¿ à¦ªà§à¦°à§Ÿà§‹à¦œà¦¨"},403);
        const rows=await env.DB.prepare("SELECT s.id,s.full_name,s.job_role,s.account_status FROM staff_team_assignments a JOIN staff_accounts s ON s.id=a.member_staff_id WHERE a.manager_staff_id=? ORDER BY s.full_name").bind(Number(auth.sub)).all();
        return json({success:true,staff:rows.results||[]});
      }
      if(url.pathname==="/api/staff/team-history"&&request.method==="GET"){
        const auth=await readAuthToken();
        if(!auth||auth.role!=="staff")return json({success:false,message:"Staff login required"},401);
        const grant=await env.DB.prepare("SELECT permission_key FROM staff_access_grants WHERE staff_id=? AND permission_key='team.history.view'").bind(Number(auth.sub)).first();
        if(!grant)return json({success:false,message:"Admin-à¦à¦° à¦…à¦¨à§à¦®à¦¤à¦¿ à¦ªà§à¦°à§Ÿà§‹à¦œà¦¨"},403);
        const memberId=Number(url.searchParams.get("staff_id"));
        const assigned=await env.DB.prepare("SELECT 1 AS ok FROM staff_team_assignments WHERE manager_staff_id=? AND member_staff_id=?").bind(Number(auth.sub),memberId).first();
        if(!assigned)return json({success:false,message:"à¦à¦‡ à¦•à¦°à§à¦®à§€ à¦†à¦ªà¦¨à¦¾à¦° à¦Ÿà¦¿à¦®à§‡ à¦¬à¦°à¦¾à¦¦à§à¦¦ à¦¨à§‡à¦‡"},403);
        const rows=await env.DB.prepare("SELECT action,before_json,after_json,occurred_at FROM staff_account_audit_events WHERE staff_id=? ORDER BY id DESC LIMIT 100").bind(memberId).all();
        return json({success:true,history:rows.results||[]});
      }
      if(url.pathname==="/api/admin/staff-access-requests"&&request.method==="GET"){
  const staffAdminAuth=await readAuthToken();if(!staffAdminAuth||staffAdminAuth.role!=="admin"||!(await isAdmin("staff.access.review")))return json({success:false,message:"শুধু অনুমোদিত Admin Access Request পর্যালোচনা করতে পারবেন"},403);
  const filter=String(url.searchParams.get("status")||"pending");
  if(!["pending","approved","rejected","all"].includes(filter))return json({success:false,message:"Invalid request status filter"},400);
  const select="SELECT r.id,r.staff_id,r.requested_permissions_json,r.status,r.created_at,r.reviewed_by,r.reviewed_at,s.full_name,s.username,s.email,s.job_role,u.name AS reviewed_by_name FROM staff_access_requests r JOIN staff_accounts s ON s.id=r.staff_id LEFT JOIN users u ON u.id=r.reviewed_by";
  const rows=filter==="all"
    ?await env.DB.prepare(select+" ORDER BY r.created_at DESC,r.id DESC LIMIT 100").all()
    :await env.DB.prepare(select+" WHERE r.status=? ORDER BY r.created_at DESC,r.id DESC LIMIT 100").bind(filter).all();
  return json({success:true,requests:rows.results||[],permissions:STAFF_REQUESTABLE_PERMISSIONS});
}
const accessRequestMatch=url.pathname.match(/^\/api\/admin\/staff-access-requests\/(\d+)$/);
      if(accessRequestMatch&&request.method==="PATCH"){
        const staffAdminAuth=await readAuthToken();if(!staffAdminAuth||staffAdminAuth.role!=="admin"||!(await isAdmin("staff.access.review")))return json({success:false,message:"à¦¶à§à¦§à§ à¦…à¦¨à§à¦®à§‹à¦¦à¦¿à¦¤ Admin Access Request à¦ªà¦°à§à¦¯à¦¾à¦²à§‹à¦šà¦¨à¦¾ à¦•à¦°à¦¤à§‡ à¦ªà¦¾à¦°à¦¬à§‡à¦¨"},403);
        const id=Number(accessRequestMatch[1]),body=await readJson(request),status=String(body.status||"");
        if(!["approved","rejected"].includes(status))return json({success:false,message:"approved à¦…à¦¥à¦¬à¦¾ rejected à¦¨à¦¿à¦°à§à¦¬à¦¾à¦šà¦¨ à¦•à¦°à§à¦¨"},400);
        const req=await env.DB.prepare("SELECT id,staff_id,requested_permissions_json,status FROM staff_access_requests WHERE id=?").bind(id).first();
        if(!req||req.status!=="pending")return json({success:false,message:"Pending request à¦ªà¦¾à¦“à§Ÿà¦¾ à¦¯à¦¾à§Ÿà¦¨à¦¿"},404);
        let requested=[];try{requested=JSON.parse(req.requested_permissions_json||"[]")}catch{}
        const chosen=Array.isArray(body.grant_permissions)?[...new Set(body.grant_permissions.map(String))]:[];
        if(status==="approved"&&(!chosen.length||chosen.some(x=>!requested.includes(x)||!Object.hasOwn(STAFF_REQUESTABLE_PERMISSIONS,x))))return json({success:false,message:"à¦¶à§à¦§à§ à¦…à¦¨à§à¦°à§‹à¦§ à¦•à¦°à¦¾ Access à¦…à¦¨à§à¦®à§‹à¦¦à¦¨ à¦•à¦°à¦¾ à¦¯à¦¾à¦¬à§‡"},400);
        const actor=await readAuthToken(),statements=[env.DB.prepare("UPDATE staff_access_requests SET status=?,reviewed_by=?,reviewed_at=CURRENT_TIMESTAMP WHERE id=? AND status='pending'").bind(status,Number(actor.sub),id)];
        if(status==="approved")for(const permission of chosen)statements.push(env.DB.prepare("INSERT OR IGNORE INTO staff_access_grants(staff_id,permission_key,granted_by) VALUES(?,?,?)").bind(req.staff_id,permission,Number(actor.sub)));
        await env.DB.batch(statements);
        return json({success:true,message:status==="approved"?"à¦¨à¦¿à¦°à§à¦¬à¦¾à¦šà¦¿à¦¤ Access à¦…à¦¨à§à¦®à§‹à¦¦à¦¿à¦¤ à¦¹à§Ÿà§‡à¦›à§‡":"Request à¦ªà§à¦°à¦¤à§à¦¯à¦¾à¦–à§à¦¯à¦¾à¦¨ à¦•à¦°à¦¾ à¦¹à§Ÿà§‡à¦›à§‡",granted:chosen});
      }
      if(url.pathname==="/api/admin/staff-assignments"&&request.method==="GET"){
        if(!(await isAdmin("staff.team.assign")))return json({success:false,message:"Account management permission required"},403);
        const rows=await env.DB.prepare("SELECT a.manager_staff_id,a.member_staff_id,m.full_name AS manager_name,s.full_name AS member_name,s.username AS member_username,s.email AS member_email,s.job_role,s.account_status FROM staff_team_assignments a JOIN staff_accounts m ON m.id=a.manager_staff_id JOIN staff_accounts s ON s.id=a.member_staff_id ORDER BY m.full_name,s.full_name").all();
        const staff=await env.DB.prepare("SELECT id,full_name,username,job_role,account_status FROM staff_accounts WHERE account_status='active' ORDER BY full_name").all();
        return json({success:true,assignments:rows.results||[],staff:staff.results||[]});
      }
      if(url.pathname==="/api/admin/staff-assignments"&&request.method==="POST"){
        if(!(await isAdmin("staff.team.assign")))return json({success:false,message:"Account management permission required"},403);
        const body=await readJson(request),manager=Number(body.manager_staff_id),member=Number(body.member_staff_id);
        if(!manager||!member||manager===member)return json({success:false,message:"Manager à¦“ Staff à¦¨à¦¿à¦°à§à¦¬à¦¾à¦šà¦¨ à¦•à¦°à§à¦¨"},400);
        const roles=await env.DB.prepare("SELECT id,job_role FROM staff_accounts WHERE id IN (?,?) AND account_status='active'").bind(manager,member).all();
        if((roles.results||[]).length!==2||!["manager","assistant_manager","marketing_manager","assistant_marketing_manager","hr_manager","operations_manager","accounts_manager","staff_supervisor","transport_manager","sales_manager","sales_supervisor"].includes(roles.results.find(x=>x.id===manager)?.job_role))return json({success:false,message:"à¦¸à¦•à§à¦°à¦¿à§Ÿ Manager à¦à¦¬à¦‚ Staff à¦¨à¦¿à¦°à§à¦¬à¦¾à¦šà¦¨ à¦•à¦°à§à¦¨"},400);
        const actor=await readAuthToken(),adminId=Number(actor.sub);
        await env.DB.batch([
          env.DB.prepare("INSERT OR IGNORE INTO staff_team_assignments(manager_staff_id,member_staff_id,assigned_by) VALUES(?,?,?)").bind(manager,member,adminId),
          env.DB.prepare("INSERT OR IGNORE INTO staff_access_grants(staff_id,permission_key,granted_by) VALUES(?,'team.members.view',?)").bind(manager,adminId)
        ]);
const people=await env.DB.prepare("SELECT id,full_name,job_role FROM staff_accounts WHERE id IN (?,?)").bind(manager,member).all();
const managerRow=(people.results||[]).find(x=>Number(x.id)===manager),memberRow=(people.results||[]).find(x=>Number(x.id)===member),identity=await getWorkforceActor(actor);
if(memberRow)await recordWorkforceEvent({actor_type:identity.actor_type,actor_id:identity.actor_id,actor_label:identity.actor_label,subject_type:"staff",subject_id:member,subject_label:memberRow.full_name,subject_role:memberRow.job_role,action:"team_assignment_created",after_json:JSON.stringify({manager_staff_id:manager,manager_name:managerRow?.full_name||"",member_staff_id:member,member_name:memberRow.full_name}),metadata_json:JSON.stringify({source:"staff-assignments"})});

        return json({success:true,message:"à¦•à¦°à§à¦®à§€ Manager-à¦à¦° à¦Ÿà¦¿à¦®à§‡ à¦¯à§à¦•à§à¦¤ à¦¹à§Ÿà§‡à¦›à§‡; Team Access à¦¸à§à¦¬à§Ÿà¦‚à¦•à§à¦°à¦¿à§Ÿà¦­à¦¾à¦¬à§‡ à¦¸à¦•à§à¦°à¦¿à§Ÿ à¦¹à§Ÿà§‡à¦›à§‡"});
      }
      if(url.pathname==="/api/admin/staff-assignments"&&request.method==="DELETE"){
  if(!(await isAdmin("staff.team.assign")))return json({success:false,message:"Account management permission required"},403);
  const body=await readJson(request),manager=Number(body.manager_staff_id),member=Number(body.member_staff_id);
  const current=await env.DB.prepare("SELECT a.manager_staff_id,a.member_staff_id,m.full_name AS manager_name,s.full_name AS member_name,s.job_role FROM staff_team_assignments a JOIN staff_accounts m ON m.id=a.manager_staff_id JOIN staff_accounts s ON s.id=a.member_staff_id WHERE a.manager_staff_id=? AND a.member_staff_id=?").bind(manager,member).first();
  if(current){const actor=await readAuthToken(),identity=await getWorkforceActor(actor);await recordWorkforceEvent({actor_type:identity.actor_type,actor_id:identity.actor_id,actor_label:identity.actor_label,subject_type:"staff",subject_id:member,subject_label:current.member_name,subject_role:current.job_role,action:"team_assignment_removed",before_json:JSON.stringify(current),metadata_json:JSON.stringify({source:"staff-assignments"})});}
  await env.DB.prepare("DELETE FROM staff_team_assignments WHERE manager_staff_id=? AND member_staff_id=?").bind(manager,member).run();
  return json({success:true,message:"Team assignment removed"});
}

// STAFF ACCOUNTS: separate workforce identities and role-based dashboards.
      const staffRoleLabels={sales_manager:"Sales Manager",sales_supervisor:"Sales Supervisor",manager:"Manager",assistant_manager:"Assistant Manager",marketing_manager:"Marketing Manager",assistant_marketing_manager:"Assistant Marketing Manager",hr_manager:"HR Manager",operations_manager:"Operations Manager",accounts_manager:"Accounts Manager",hr_assistant:"HR Assistant",marketing_assistant:"Marketing Assistant",general_assistant:"General Assistant",customer_support_assistant:"Customer Support Assistant",accounts_assistant:"Accounts Assistant",inventory_assistant:"Inventory Assistant",staff:"Staff",staff_supervisor:"Staff Supervisor",transport_manager:"Transport Manager"};
      if(url.pathname==="/api/admin/staff-accounts"&&request.method==="GET"){
        const staffAdminAuth=await readAuthToken();if(!staffAdminAuth||staffAdminAuth.role!=="admin"||!(await isAdmin("accounts.manage")))return json({success:false,message:"à¦¶à§à¦§à§ à¦…à¦¨à§à¦®à§‹à¦¦à¦¿à¦¤ Admin à¦•à¦°à§à¦®à§€ à¦…à§à¦¯à¦¾à¦•à¦¾à¦‰à¦¨à§à¦Ÿ à¦¨à¦¿à§Ÿà¦¨à§à¦¤à§à¦°à¦£ à¦•à¦°à¦¤à§‡ à¦ªà¦¾à¦°à¦¬à§‡à¦¨"},403);
        const rows=await env.DB.prepare("SELECT id,full_name,username,email,mobile_number,job_role,account_status,created_at FROM staff_accounts ORDER BY id DESC LIMIT 200").all();
        return json({success:true,staff:rows.results||[],roles:Object.entries(staffRoleLabels).map(([value,label])=>({value,label}))});
      }
      if(url.pathname==="/api/admin/staff-accounts"&&request.method==="POST"){
        const staffAdminAuth=await readAuthToken();if(!staffAdminAuth||staffAdminAuth.role!=="admin"||!(await isAdmin("accounts.manage")))return json({success:false,message:"à¦¶à§à¦§à§ à¦…à¦¨à§à¦®à§‹à¦¦à¦¿à¦¤ Admin à¦•à¦°à§à¦®à§€ à¦…à§à¦¯à¦¾à¦•à¦¾à¦‰à¦¨à§à¦Ÿ à¦¤à§ˆà¦°à¦¿ à¦•à¦°à¦¤à§‡ à¦ªà¦¾à¦°à¦¬à§‡à¦¨"},403);
        const body=await readJson(request),fullName=String(body.full_name||"").trim(),username=String(body.username||"").trim().toLowerCase(),email=String(body.email||"").trim().toLowerCase(),mobileNumber=String(body.mobile_number||"").trim(),password=String(body.password||""),jobRole=String(body.job_role||"");
        if(fullName.length<2||fullName.length>100||!/^[a-z0-9._-]{3,32}$/.test(username)||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||mobileNumber.length<5||mobileNumber.length>40||password.length<10||password.length>128||!Object.hasOwn(staffRoleLabels,jobRole))return json({success:false,message:"à¦¨à¦¾à¦®, Username, Email, Mobile Number, à§§à§¦+ à¦…à¦•à§à¦·à¦°à§‡à¦° Password à¦à¦¬à¦‚ à¦¬à§ˆà¦§ à¦•à¦°à§à¦®à§€ à¦ªà¦¦ à¦¦à¦¿à¦¨"},400);
        const duplicate=await env.DB.prepare("SELECT id FROM staff_accounts WHERE lower(username)=? OR lower(email)=? LIMIT 1").bind(username,email).first();
        const userDuplicate=await env.DB.prepare("SELECT id FROM users WHERE lower(email)=? LIMIT 1").bind(email).first();
        const adminUsernameDuplicate=await env.DB.prepare("SELECT user_id FROM admin_accounts WHERE lower(username)=? LIMIT 1").bind(username).first();
        if(duplicate||userDuplicate||adminUsernameDuplicate)return json({success:false,message:"à¦à¦‡ Username à¦…à¦¥à¦¬à¦¾ Email à¦†à¦—à§‡ à¦¥à§‡à¦•à§‡à¦‡ à¦¬à§à¦¯à¦¬à¦¹à§ƒà¦¤ à¦¹à¦šà§à¦›à§‡"},409);
        const auth=await readAuthToken(),hash=await hashPassword(password);
        const result=await env.DB.prepare("INSERT INTO staff_accounts(full_name,username,email,mobile_number,password_hash,job_role,created_by) VALUES(?,?,?,?,?,?,?) RETURNING id,full_name,username,email,mobile_number,job_role,account_status,created_at").bind(fullName,username,email,mobileNumber,hash,jobRole,Number(auth.sub)).first();
        await env.DB.prepare("INSERT INTO staff_account_audit_events(actor_admin_id,staff_id,action,after_json) VALUES(?,?,'created',?)").bind(Number(auth.sub),result.id,JSON.stringify({full_name:result.full_name,username:result.username,email:result.email,mobile_number:result.mobile_number,job_role:result.job_role,account_status:result.account_status})).run();
        return json({success:true,message:staffRoleLabels[jobRole]+" Dashboard-à¦¸à¦¹ à¦•à¦°à§à¦®à§€ à¦…à§à¦¯à¦¾à¦•à¦¾à¦‰à¦¨à§à¦Ÿ à¦¤à§ˆà¦°à¦¿ à¦¹à¦¯à¦¼à§‡à¦›à§‡",staff:result},201);
      }
      const staffAccountMatch=url.pathname.match(/^\/api\/admin\/staff-accounts\/(\d+)$/);
      if(staffAccountMatch&&request.method==="PATCH"){
        const staffAdminAuth=await readAuthToken();if(!staffAdminAuth||staffAdminAuth.role!=="admin"||!(await isAdmin("accounts.manage")))return json({success:false,message:"à¦¶à§à¦§à§ à¦…à¦¨à§à¦®à§‹à¦¦à¦¿à¦¤ Admin à¦•à¦°à§à¦®à§€ à¦…à§à¦¯à¦¾à¦•à¦¾à¦‰à¦¨à§à¦Ÿ à¦ªà¦°à¦¿à¦¬à¦°à§à¦¤à¦¨ à¦•à¦°à¦¤à§‡ à¦ªà¦¾à¦°à¦¬à§‡à¦¨"},403);
        const id=Number(staffAccountMatch[1]),body=await readJson(request);
        const current=await env.DB.prepare("SELECT id,full_name,username,email,mobile_number,job_role,account_status FROM staff_accounts WHERE id=?").bind(id).first();
        if(!current)return json({success:false,message:"Staff account not found"},404);
        const actor=await readAuthToken();
        const hasProfileFields=["full_name","username","email","mobile_number","job_role","password"].some(key=>Object.hasOwn(body,key));
        if(hasProfileFields){
          const fullName=Object.hasOwn(body,"full_name")?String(body.full_name||"").trim():current.full_name;
          const username=Object.hasOwn(body,"username")?String(body.username||"").trim().toLowerCase():current.username;
          const email=Object.hasOwn(body,"email")?String(body.email||"").trim().toLowerCase():current.email;
          const mobileNumber=Object.hasOwn(body,"mobile_number")?String(body.mobile_number||"").trim():current.mobile_number;
          const nextRole=Object.hasOwn(body,"job_role")?String(body.job_role||""):current.job_role;
          const newPassword=Object.hasOwn(body,"password")?String(body.password||""):"";
          if(fullName.length<2||fullName.length>100||!/^[a-z0-9._-]{3,32}$/.test(username)||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||mobileNumber.length<5||mobileNumber.length>40||!Object.hasOwn(staffRoleLabels,nextRole)||(Object.hasOwn(body,"password")&&(newPassword.length<10||newPassword.length>128))){
            return json({success:false,message:"à¦¨à¦¾à¦®, à¦¬à§ˆà¦§ Username, Email à¦à¦¬à¦‚ Employee Role à¦¦à¦¿à¦¨"},400);
          }
          const duplicate=await env.DB.prepare("SELECT id FROM staff_accounts WHERE id<>? AND (lower(username)=? OR lower(email)=?) LIMIT 1").bind(id,username,email).first();
          const userDuplicate=await env.DB.prepare("SELECT id FROM users WHERE lower(email)=? LIMIT 1").bind(email).first();
          const adminUsernameDuplicate=await env.DB.prepare("SELECT user_id FROM admin_accounts WHERE lower(username)=? LIMIT 1").bind(username).first();
          if(duplicate||userDuplicate||adminUsernameDuplicate)return json({success:false,message:"à¦à¦‡ Username à¦…à¦¥à¦¬à¦¾ Email à¦†à¦—à§‡ à¦¥à§‡à¦•à§‡à¦‡ à¦¬à§à¦¯à¦¬à¦¹à§ƒà¦¤ à¦¹à¦šà§à¦›à§‡"},409);
          const before={full_name:current.full_name,username:current.username,email:current.email,mobile_number:current.mobile_number,job_role:current.job_role};
          const after={full_name:fullName,username,email,mobile_number:mobileNumber,job_role:nextRole};
          if(Object.hasOwn(body,"password")){
            const passwordHash=await hashPassword(newPassword);
            await env.DB.prepare("UPDATE staff_accounts SET full_name=?,username=?,email=?,mobile_number=?,password_hash=?,job_role=?,updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(fullName,username,email,mobileNumber,passwordHash,nextRole,id).run();
          }else{
            await env.DB.prepare("UPDATE staff_accounts SET full_name=?,username=?,email=?,mobile_number=?,job_role=?,updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(fullName,username,email,mobileNumber,nextRole,id).run();
          }
          await env.DB.prepare("INSERT INTO staff_account_audit_events(actor_admin_id,staff_id,action,before_json,after_json) VALUES(?,?, 'profile_updated',?,?)").bind(Number(actor.sub),id,JSON.stringify(before),JSON.stringify(after)).run();
          if(Object.hasOwn(body,"password")||username!==current.username||email!==current.email){
            await env.DB.prepare("UPDATE staff_auth_sessions SET revoked_at=datetime('now') WHERE staff_id=? AND revoked_at IS NULL").bind(id).run();
          }
          return json({success:true,message:"à¦•à¦°à§à¦®à§€à¦° à¦¨à¦¾à¦®, Username, Email à¦“ Role à¦†à¦ªà¦¡à§‡à¦Ÿ à¦¹à§Ÿà§‡à¦›à§‡"});
        }
        const status=String(body.account_status||"");
        if(!["active","disabled"].includes(status))return json({success:false,message:"Status active à¦…à¦¥à¦¬à¦¾ disabled à¦¹à¦¤à§‡ à¦¹à¦¬à§‡"},400);
        await env.DB.batch([env.DB.prepare("UPDATE staff_accounts SET account_status=?,updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(status,id),env.DB.prepare("UPDATE staff_auth_sessions SET revoked_at=datetime('now') WHERE staff_id=? AND revoked_at IS NULL").bind(id)]);
        await env.DB.prepare("INSERT INTO staff_account_audit_events(actor_admin_id,staff_id,action,before_json,after_json) VALUES(?,?, 'status_changed',?,?)").bind(Number(actor.sub),id,JSON.stringify({account_status:current.account_status}),JSON.stringify({account_status:status})).run();
        return json({success:true,message:"à¦•à¦°à§à¦®à§€ à¦…à§à¦¯à¦¾à¦•à¦¾à¦‰à¦¨à§à¦Ÿà§‡à¦° à¦…à¦¬à¦¸à§à¦¥à¦¾ à¦ªà¦°à¦¿à¦¬à¦°à§à¦¤à¦¨ à¦¹à¦¯à¦¼à§‡à¦›à§‡"});
      }
      if(staffAccountMatch&&request.method==="DELETE"){
  const auth=await readAuthToken();if(!auth||auth.role!=="admin"||!(await isAdmin("accounts.manage")))return json({success:false,message:"শুধু অনুমোদিত Admin কর্মী অ্যাকাউন্ট পরিবর্তন করতে পারবেন"},403);
  return json({success:false,message:"Staff History সংরক্ষণের জন্য স্থায়ীভাবে Delete করা যাবে না। Account Status Disabled করুন।"},409);
}

// ADMIN: BUYER / VENDOR / RIDER ACCOUNT LIFECYCLE
      if (url.pathname === "/api/admin/accounts" && request.method === "GET") {
        if (!(await isAdmin("accounts.manage"))) return json({success:false,message:"Account management permission required"},403);
        const role=String(url.searchParams.get("role")||"").trim();
        const status=String(url.searchParams.get("status")||"").trim();
        const q=String(url.searchParams.get("q")||"").trim().slice(0,80);
        if(role && !["buyer","vendor","delivery_man"].includes(role)) return json({success:false,message:"Invalid account role"},400);
        if(status && !["active","disabled","deleted"].includes(status)) return json({success:false,message:"Invalid account status"},400);
        const rows=await env.DB.prepare("SELECT u.id,u.name,u.email,u.phone,u.role,u.account_status,u.created_at,v.shop_name,v.approval_status AS vendor_approval_status,d.vehicle_type,d.vehicle_number,d.approval_status AS delivery_approval_status FROM users u LEFT JOIN vendor_profiles v ON v.user_id=u.id LEFT JOIN delivery_profiles d ON d.user_id=u.id WHERE u.role IN ('buyer','vendor','delivery_man') AND (?='' OR u.role=?) AND (?='' OR u.account_status=?) AND (?='' OR instr(lower(COALESCE(u.name,'')||' '||COALESCE(u.email,'')||' '||COALESCE(u.phone,'')),lower(?))>0 OR CAST(u.id AS TEXT)=?) ORDER BY u.created_at DESC,u.id DESC LIMIT 200").bind(role,role,status,status,q,q,q).all();
        return json({success:true,accounts:rows.results||[]});
      }

      if (url.pathname === "/api/admin/accounts" && request.method === "POST") {
        if (!(await isAdmin("accounts.create"))) return json({success:false,message:"Account creation permission required"},403);
        const body=await readJson(request);
        const role=String(body.role||"").trim();
        const name=String(body.name||"").trim();
        const email=String(body.email||"").trim().toLowerCase();
        const phone=String(body.phone||"").trim()||null;
        const password=String(body.password||"");
        const shopName=String(body.shop_name||"").trim();
        const shopDescription=String(body.shop_description||"").trim();
        const address=String(body.address||"").trim();
        const vehicleType=String(body.vehicle_type||"").trim();
        const vehicleNumber=String(body.vehicle_number||"").trim();
        if(!["buyer","vendor","delivery_man"].includes(role)) return json({success:false,message:"Buyer, Vendor à¦…à¦¥à¦¬à¦¾ Rider role à¦¨à¦¿à¦°à§à¦¬à¦¾à¦šà¦¨ à¦•à¦°à§à¦¨"},400);
        if(!name||name.length>100) return json({success:false,message:"à¦¸à¦ à¦¿à¦• à¦¨à¦¾à¦® à¦¦à¦¿à¦¨"},400);
        if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254) return json({success:false,message:"à¦¸à¦ à¦¿à¦• à¦‡à¦®à§‡à¦‡à¦² à¦¦à¦¿à¦¨"},400);
        if(phone&&!/^\+[1-9]\d{7,14}$/.test(phone)) return json({success:false,message:"à¦«à§‹à¦¨ à¦¨à¦®à§à¦¬à¦° E.164 à¦«à¦°à¦®à§à¦¯à¦¾à¦Ÿà§‡ à¦¦à¦¿à¦¨"},400);
        if(password.length<10||password.length>128) return json({success:false,message:"à¦ªà¦¾à¦¸à¦“à¦¯à¦¼à¦¾à¦°à§à¦¡ à¦•à¦®à¦ªà¦•à§à¦·à§‡ à§§à§¦ à¦…à¦•à§à¦·à¦°à§‡à¦° à¦¹à¦¤à§‡ à¦¹à¦¬à§‡"},400);
        if(role==="vendor"&&!shopName) return json({success:false,message:"à¦­à§‡à¦¨à§à¦¡à¦°à§‡à¦° à¦¦à§‹à¦•à¦¾à¦¨à§‡à¦° à¦¨à¦¾à¦® à¦¦à¦¿à¦¨"},400);
        const duplicate=await env.DB.prepare("SELECT id FROM users WHERE lower(email)=? OR (? IS NOT NULL AND phone=?) LIMIT 1").bind(email,phone,phone).first();
        if(duplicate) return json({success:false,message:"à¦à¦‡ à¦‡à¦®à§‡à¦‡à¦² à¦…à¦¥à¦¬à¦¾ à¦«à§‹à¦¨à§‡ à¦…à§à¦¯à¦¾à¦•à¦¾à¦‰à¦¨à§à¦Ÿ à¦†à¦—à§‡ à¦¥à§‡à¦•à§‡à¦‡ à¦†à¦›à§‡"},409);
        const actor=await readAuthToken();
        if(!actor||actor.role!=="admin") return json({success:false,message:"Admin authentication required"},401);
        const passwordHash=await hashPassword(password);
        const statements=[env.DB.prepare("INSERT INTO users(name,email,phone,password_hash,role,account_status) VALUES(?,?,?,?,?,'active')").bind(name,email,phone,passwordHash,role)];
        if(role==="vendor") statements.push(env.DB.prepare("INSERT INTO vendor_profiles(user_id,shop_name,shop_description,address,approval_status) SELECT id,?,?,?,'pending' FROM users WHERE lower(email)=? AND role='vendor' ORDER BY id DESC LIMIT 1").bind(shopName,shopDescription,address,email));
        if(role==="delivery_man") statements.push(env.DB.prepare("INSERT INTO delivery_profiles(user_id,vehicle_type,vehicle_number,address,approval_status) SELECT id,?,?,?,'pending' FROM users WHERE lower(email)=? AND role='delivery_man' ORDER BY id DESC LIMIT 1").bind(vehicleType,vehicleNumber,address,email));
        statements.push(env.DB.prepare("INSERT INTO admin_account_audit_events(actor_user_id,target_user_id,target_role,action,after_json) SELECT ?,id,role,'account_created',json_object('name',name,'email',email,'role',role,'account_status',account_status) FROM users WHERE lower(email)=? AND role=? ORDER BY id DESC LIMIT 1").bind(Number(actor.sub),email,role));
        await env.DB.batch(statements);
        const created=await env.DB.prepare("SELECT id,name,email,phone,role,account_status,created_at FROM users WHERE lower(email)=? AND role=? ORDER BY id DESC LIMIT 1").bind(email,role).first();
        return json({success:true,message:"à¦…à§à¦¯à¦¾à¦•à¦¾à¦‰à¦¨à§à¦Ÿ à¦¤à§ˆà¦°à¦¿ à¦¹à¦¯à¦¼à§‡à¦›à§‡à¥¤ Vendor/Rider approval à¦†à¦²à¦¾à¦¦à¦¾à¦­à¦¾à¦¬à§‡ à¦¸à¦®à§à¦ªà¦¨à§à¦¨ à¦•à¦°à¦¤à§‡ à¦¹à¦¬à§‡à¥¤",account:created},201);
      }

      const managedAccountMatch=url.pathname.match(/^\/api\/admin\/accounts\/(\d+)$/);
      if(managedAccountMatch && request.method==="PATCH"){
        if(!(await isAdmin("accounts.manage"))) return json({success:false,message:"Account management permission required"},403);
        const targetId=Number(managedAccountMatch[1]);
        const body=await readJson(request);
        const target=await env.DB.prepare("SELECT id,name,email,phone,role,account_status FROM users WHERE id=? AND role IN ('buyer','vendor','delivery_man') LIMIT 1").bind(targetId).first();
        if(!target) return json({success:false,message:"Account not found"},404);
        if(target.account_status==="deleted") return json({success:false,message:"Archived account cannot be edited"},409);
        const name=body.name===undefined?target.name:String(body.name||"").trim();
        const email=body.email===undefined?target.email:String(body.email||"").trim().toLowerCase();
        const phone=body.phone===undefined?target.phone:(String(body.phone||"").trim()||null);
        const nextStatus=body.account_status===undefined?target.account_status:String(body.account_status);
        if(!["active","disabled"].includes(nextStatus)) return json({success:false,message:"Status must be active or disabled; use DELETE to archive"},400);
        if(!name||name.length>100||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({success:false,message:"à¦¨à¦¾à¦® à¦“ à¦¸à¦ à¦¿à¦• à¦‡à¦®à§‡à¦‡à¦² à¦¦à¦¿à¦¨"},400);
        if(phone&&!/^\+[1-9]\d{7,14}$/.test(phone)) return json({success:false,message:"à¦«à§‹à¦¨ à¦¨à¦®à§à¦¬à¦° E.164 à¦«à¦°à¦®à§à¦¯à¦¾à¦Ÿà§‡ à¦¦à¦¿à¦¨"},400);
        const duplicate=await env.DB.prepare("SELECT id FROM users WHERE id<>? AND (lower(email)=? OR (? IS NOT NULL AND phone=?)) LIMIT 1").bind(targetId,email,phone,phone).first();
        if(duplicate) return json({success:false,message:"à¦à¦‡ à¦‡à¦®à§‡à¦‡à¦² à¦…à¦¥à¦¬à¦¾ à¦«à§‹à¦¨ à¦…à¦¨à§à¦¯ à¦…à§à¦¯à¦¾à¦•à¦¾à¦‰à¦¨à§à¦Ÿà§‡ à¦¬à§à¦¯à¦¬à¦¹à§ƒà¦¤ à¦¹à¦šà§à¦›à§‡"},409);
        const actor=await readAuthToken();
        const action=nextStatus!==target.account_status?"account_status_changed":"account_updated";
        const profileChanged=name!==target.name||email!==target.email||phone!==target.phone;
        // Build a complete, truthful snapshot from the current database row.
        // Do not depend on an earlier history event existing: first-time edits
        // must still have a populated Before snapshot.
        const previousProfile={name:target.name,email:target.email,phone:target.phone,account_status:target.account_status};
        if(target.role==="vendor"){
          const profile=await env.DB.prepare("SELECT shop_name,shop_description,address,approval_status,commission_rate FROM vendor_profiles WHERE user_id=?").bind(targetId).first();
          if(profile)Object.assign(previousProfile,profile);
        }else if(target.role==="delivery_man"){
          const profile=await env.DB.prepare("SELECT vehicle_type,vehicle_number,address,approval_status FROM delivery_profiles WHERE user_id=?").bind(targetId).first();
          if(profile)Object.assign(previousProfile,profile);
        }
        const nextProfile={...previousProfile,name,email,phone,account_status:nextStatus};
        const profileSnapshotChanged=JSON.stringify(previousProfile)!==JSON.stringify(nextProfile);
        const accountStatements=[
          env.DB.prepare("UPDATE users SET name=?,email=?,phone=?,account_status=?,account_status_updated_at=CASE WHEN account_status<>? THEN CURRENT_TIMESTAMP ELSE account_status_updated_at END,account_status_updated_by=CASE WHEN account_status<>? THEN ? ELSE account_status_updated_by END WHERE id=?").bind(name,email,phone,nextStatus,nextStatus,nextStatus,Number(actor.sub),targetId),
          env.DB.prepare("INSERT INTO admin_account_audit_events(actor_user_id,target_user_id,target_role,action,before_json,after_json) VALUES(?,?,?,?,?,?)").bind(Number(actor.sub),targetId,target.role,action,JSON.stringify(target),JSON.stringify({name,email,phone,account_status:nextStatus}))
        ];
        if(profileSnapshotChanged) accountStatements.push(env.DB.prepare("INSERT INTO account_profile_history(user_id,profile_role,event_type,before_json,after_json,actor_user_id,occurred_at) VALUES(?,?,?, ?,?,?,datetime('now'))").bind(targetId,target.role,action==="account_status_changed"?"status_changed":"profile_updated",JSON.stringify(previousProfile),JSON.stringify(nextProfile),Number(actor.sub)));
        await env.DB.batch(accountStatements);
        return json({success:true,message:nextStatus==="disabled"?"à¦…à§à¦¯à¦¾à¦•à¦¾à¦‰à¦¨à§à¦Ÿ à¦¨à¦¿à¦·à§à¦•à§à¦°à¦¿à¦¯à¦¼ à¦•à¦°à¦¾ à¦¹à¦¯à¦¼à§‡à¦›à§‡":nextStatus==="active"?"à¦…à§à¦¯à¦¾à¦•à¦¾à¦‰à¦¨à§à¦Ÿ à¦¸à¦•à§à¦°à¦¿à¦¯à¦¼ à¦•à¦°à¦¾ à¦¹à¦¯à¦¼à§‡à¦›à§‡":"à¦…à§à¦¯à¦¾à¦•à¦¾à¦‰à¦¨à§à¦Ÿà§‡à¦° à¦¤à¦¥à§à¦¯ à¦†à¦ªà¦¡à§‡à¦Ÿ à¦¹à¦¯à¦¼à§‡à¦›à§‡"});
      }

      if(managedAccountMatch && request.method==="DELETE"){
        if(!(await isAdmin("accounts.delete"))) return json({success:false,message:"Account deletion permission required"},403);
        const targetId=Number(managedAccountMatch[1]);
        const target=await env.DB.prepare("SELECT id,name,email,phone,role,account_status FROM users WHERE id=? AND role IN ('buyer','vendor','delivery_man') LIMIT 1").bind(targetId).first();
        if(!target) return json({success:false,message:"Account not found"},404);
        if(target.account_status==="deleted") return json({success:false,message:"Account is already archived"},409);
        const actor=await readAuthToken();
        const anonymizedName="Deleted "+target.role+" #"+target.id;
        const tombstoneEmail="deleted+"+target.id+"@accounts.onlinebazar.invalid";
        const statements=[];
        if(target.role==="buyer") statements.push(env.DB.prepare("DELETE FROM buyer_addresses WHERE buyer_id=?").bind(targetId));
        else if(target.role==="vendor") statements.push(env.DB.prepare("UPDATE vendor_profiles SET shop_name=?,shop_description=NULL,address=NULL,approval_status='rejected' WHERE user_id=?").bind("Archived shop #"+target.id,targetId));
        else if(target.role==="delivery_man") statements.push(env.DB.prepare("UPDATE delivery_profiles SET vehicle_type=NULL,vehicle_number=NULL,address=NULL,approval_status='rejected' WHERE user_id=?").bind(targetId));
        statements.push(env.DB.prepare("UPDATE users SET name=?,email=?,phone=NULL,password_hash=?,account_status='deleted',account_status_updated_at=CURRENT_TIMESTAMP,account_status_updated_by=? WHERE id=?").bind(anonymizedName,"deleted$"+target.id,Number(actor.sub),targetId));
        statements.push(env.DB.prepare("INSERT INTO admin_account_audit_events(actor_user_id,target_user_id,target_role,action,before_json,after_json,reason) VALUES(?,?,?,'account_archived',?,?,?)").bind(Number(actor.sub),targetId,target.role,JSON.stringify({name:target.name,account_status:target.account_status}),JSON.stringify({name:anonymizedName,account_status:"deleted"}),"Admin archive"));
        await env.DB.batch(statements);
        return json({success:true,message:"à¦…à§à¦¯à¦¾à¦•à¦¾à¦‰à¦¨à§à¦Ÿ à¦†à¦°à§à¦•à¦¾à¦‡à¦­ à¦•à¦°à¦¾ à¦¹à¦¯à¦¼à§‡à¦›à§‡; à¦…à¦°à§à¦¡à¦¾à¦° à¦“ à¦†à¦°à§à¦¥à¦¿à¦• à¦°à§‡à¦•à¦°à§à¦¡ à¦…à¦•à§à¦·à¦¤ à¦†à¦›à§‡à¥¤"});
      }

      // ADMIN: BUYER PROFILE DIRECTORY â€” profile/contact fields only; never order history.
      if (url.pathname === "/api/admin/buyer-profiles" && request.method === "GET") {
        if (!(await isAdmin())) return json({success:false,message:"Buyer profile permission required"},403);
        const rows = await env.DB.prepare(`
          SELECT u.id AS user_id,
                 u.name,
                 u.email,
                 u.phone,
                 (SELECT o.delivery_address
                  FROM orders o
                  WHERE o.buyer_id=u.id
                  ORDER BY o.created_at DESC,o.id DESC
                  LIMIT 1) AS address,
                 u.created_at
          FROM users u
          WHERE u.role='buyer'
          ORDER BY u.created_at DESC,u.id DESC
          LIMIT 200
        `).all();
        return json({success:true,buyer_profiles:rows.results||[]});
      }

      // ADMIN: VENDOR PROFILE MODERATION
      if (url.pathname === "/api/admin/vendor-profiles" && request.method === "GET") {
        if (!(await isAdmin())) return json({success:false,message:"Admin access required"},403);
        const rows = await env.DB.prepare(`
          SELECT u.id AS user_id,u.name,u.email,u.phone,v.shop_name,v.shop_description,v.address,v.commission_rate,v.approval_status,v.created_at
          FROM vendor_profiles v
          JOIN users u ON u.id=v.user_id
          WHERE u.role='vendor'
          ORDER BY v.id DESC LIMIT 100
        `).all();
        return json({success:true,vendor_profiles:rows.results||[]});
      }
      const vendorApprovalMatch = url.pathname.match(/^\/api\/admin\/vendor-profiles\/(\d+)\/status$/);
      if (vendorApprovalMatch && request.method === "PATCH") {
        if (!(await isAdmin())) return json({success:false,message:"Admin access required"},403);
        const body = await readJson(request);
        const status = String(body.status||"");
        const commissionRate = body.commission_rate === undefined ? null : Number(body.commission_rate);
        if (!["approved","rejected","pending"].includes(status)) return json({success:false,message:"Invalid approval status"},400);
        if (commissionRate !== null && (!Number.isFinite(commissionRate) || commissionRate < 0 || commissionRate > 100)) {
          return json({success:false,message:"Commission rate must be between 0 and 100"},400);
        }
        const vendorId=Number(vendorApprovalMatch[1]);
        const before=await env.DB.prepare("SELECT approval_status,commission_rate FROM vendor_profiles WHERE user_id=?").bind(vendorId).first();
        const updated = await env.DB.prepare(`
          UPDATE vendor_profiles
          SET approval_status=?, commission_rate=COALESCE(?,commission_rate)
          WHERE user_id=? AND EXISTS (SELECT 1 FROM users WHERE users.id=vendor_profiles.user_id AND users.role='vendor')
          RETURNING *
        `).bind(status,commissionRate,vendorId).first();
        if (!updated) return json({success:false,message:"Vendor profile not found"},404);
        if(before && (before.approval_status!==updated.approval_status || Number(before.commission_rate)!==Number(updated.commission_rate))){
          const actor=await readAuthToken();
          await env.DB.prepare(`
            INSERT INTO account_profile_history(user_id,profile_role,event_type,before_json,after_json,actor_user_id,occurred_at)
            VALUES(?,'vendor','profile_updated',?,?,?,datetime('now'))
          `).bind(vendorId,JSON.stringify(before),JSON.stringify({approval_status:updated.approval_status,commission_rate:updated.commission_rate}),actor?.sub||null).run();
        }
        return json({success:true,message:"Vendor approval status updated",vendor_profile:updated});
      }

      // ADMIN: COMPLETE VENDOR MANAGEMENT WORKSPACE.
      if (url.pathname === "/api/admin/vendor-management" && request.method === "GET") {
        if (!(await isAdmin("vendors.view"))) return json({success:false,message:"Vendor view permission required"},403);
        const rows = await env.DB.prepare(`
          SELECT u.id AS user_id,u.name,u.email,u.phone,u.account_status,
                 v.shop_name,v.shop_description,v.address,v.commission_rate,v.approval_status,v.created_at AS vendor_created_at,
                 (SELECT COUNT(*) FROM products p WHERE p.vendor_id=u.id) AS uploaded_products,
                 (SELECT COUNT(*) FROM products p WHERE p.vendor_id=u.id AND p.status='approved') AS approved_products,
                 (SELECT COUNT(*) FROM products p WHERE p.vendor_id=u.id AND p.status='pending') AS pending_products,
                 (SELECT COUNT(*) FROM products p WHERE p.vendor_id=u.id AND p.status='rejected') AS rejected_products,
                 (SELECT COUNT(*) FROM vendor_product_drafts d WHERE d.vendor_id=u.id) AS draft_products,
                 (SELECT COALESCE(SUM(oi.quantity),0) FROM order_items oi JOIN orders o ON o.id=oi.order_id WHERE oi.vendor_id=u.id AND LOWER(o.order_status)!='cancelled' AND LOWER(o.payment_status)='paid') AS sold_quantity,
                 (SELECT COALESCE(SUM(oi.quantity),0) FROM order_items oi JOIN orders o ON o.id=oi.order_id WHERE oi.vendor_id=u.id AND LOWER(o.order_status)='cancelled') AS cancelled_quantity,
                 (SELECT COUNT(DISTINCT o.id) FROM order_items oi JOIN orders o ON o.id=oi.order_id WHERE oi.vendor_id=u.id) AS order_count,
                 (SELECT COUNT(DISTINCT o.id) FROM order_items oi JOIN orders o ON o.id=oi.order_id WHERE oi.vendor_id=u.id AND LOWER(o.order_status) NOT IN ('delivered','cancelled')) AS active_orders,
                 (SELECT COALESCE(SUM(oi.quantity*oi.unit_price),0) FROM order_items oi JOIN orders o ON o.id=oi.order_id WHERE oi.vendor_id=u.id AND LOWER(o.order_status)!='cancelled' AND LOWER(o.payment_status)='paid') AS paid_sales,
                 (SELECT COALESCE(SUM(l.gross_amount),0) FROM vendor_earnings_ledger l WHERE l.vendor_id=u.id) AS ledger_gross_sales,
                 (SELECT COALESCE(SUM(l.commission_amount),0) FROM vendor_earnings_ledger l WHERE l.vendor_id=u.id) AS commission_amount,
                 (SELECT COALESCE(SUM(l.net_amount),0) FROM vendor_earnings_ledger l WHERE l.vendor_id=u.id) AS net_earnings,
                 (SELECT COALESCE(SUM(r.amount),0) FROM vendor_payout_requests r WHERE r.vendor_id=u.id AND r.status='paid') AS paid_out,
                 (SELECT COALESCE(SUM(r.amount),0) FROM vendor_payout_requests r WHERE r.vendor_id=u.id AND r.status IN ('pending','approved')) AS payout_reserved,
                 (SELECT COUNT(*) FROM vendor_payout_requests r WHERE r.vendor_id=u.id AND r.status='pending') AS pending_payouts
          FROM vendor_profiles v JOIN users u ON u.id=v.user_id
          WHERE u.role='vendor'
          ORDER BY CASE v.approval_status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END,v.id DESC
        `).all();
        return json({success:true,vendors:rows.results||[],count:(rows.results||[]).length});
      }

      const vendorManagementMatch = url.pathname.match(/^\/api\/admin\/vendor-management\/(\d+)$/);
      if (vendorManagementMatch && request.method === "GET") {
        if (!(await isAdmin("vendors.view"))) return json({success:false,message:"Vendor view permission required"},403);
        const vendorId=Number(vendorManagementMatch[1]);
        const vendor=await env.DB.prepare(`
          SELECT u.id AS user_id,u.name,u.email,u.phone,u.account_status,u.created_at AS account_created_at,
                 v.shop_name,v.shop_description,v.address,v.commission_rate,v.approval_status,v.created_at AS vendor_created_at
          FROM users u JOIN vendor_profiles v ON v.user_id=u.id
          WHERE u.id=? AND u.role='vendor' LIMIT 1
        `).bind(vendorId).first();
        if(!vendor)return json({success:false,message:"Vendor not found"},404);
        const [products,drafts,orders,ledger,payouts,profileHistory]=await Promise.all([
          env.DB.prepare(`
            SELECT p.*,COALESCE((SELECT SUM(oi.quantity) FROM order_items oi JOIN orders o ON o.id=oi.order_id WHERE oi.product_id=p.id AND oi.vendor_id=p.vendor_id AND LOWER(o.order_status)!='cancelled' AND LOWER(o.payment_status)='paid'),0) AS sold_quantity,
                   COALESCE((SELECT SUM(oi.quantity) FROM order_items oi JOIN orders o ON o.id=oi.order_id WHERE oi.product_id=p.id AND oi.vendor_id=p.vendor_id AND LOWER(o.order_status)='cancelled'),0) AS cancelled_quantity
            FROM products p WHERE p.vendor_id=? ORDER BY p.id DESC
          `).bind(vendorId).all(),
          env.DB.prepare("SELECT * FROM vendor_product_drafts WHERE vendor_id=? ORDER BY updated_at DESC,id DESC").bind(vendorId).all(),
          env.DB.prepare(`
            SELECT DISTINCT o.id,o.buyer_id,o.total_amount,
                   (SELECT COALESCE(SUM(vi.quantity*vi.unit_price),0) FROM order_items vi WHERE vi.order_id=o.id AND vi.vendor_id=?) AS vendor_subtotal,
                   o.order_status,o.payment_status,o.payment_method,o.delivery_address,o.phone,o.created_at,o.delivered_at,
                   buyer.name AS buyer_name
            FROM orders o JOIN order_items oi ON oi.order_id=o.id
            LEFT JOIN users buyer ON buyer.id=o.buyer_id
            WHERE oi.vendor_id=? ORDER BY o.created_at DESC,o.id DESC
          `).bind(vendorId,vendorId).all(),
          env.DB.prepare(`
            SELECT l.id,l.order_id,l.product_id,p.name AS product_name,l.quantity,l.gross_amount,l.commission_rate,l.commission_amount,l.net_amount,l.earning_date
            FROM vendor_earnings_ledger l LEFT JOIN products p ON p.id=l.product_id
            WHERE l.vendor_id=? ORDER BY l.earning_date DESC,l.id DESC
          `).bind(vendorId).all(),
          env.DB.prepare("SELECT id,amount,payout_method,payout_note,status,payment_reference,admin_note,created_at,reviewed_at,paid_at FROM vendor_payout_requests WHERE vendor_id=? ORDER BY id DESC").bind(vendorId).all(),
          env.DB.prepare("SELECT id,event_type,before_json,after_json,actor_user_id,occurred_at FROM account_profile_history WHERE user_id=? AND profile_role='vendor' ORDER BY occurred_at DESC,id DESC").bind(vendorId).all()
        ]);
        const orderIds=(orders.results||[]).map(x=>Number(x.id));
        let orderItems=[];
        if(orderIds.length){
          const rows=await env.DB.prepare(`
            SELECT oi.order_id,oi.product_id,p.name AS product_name,oi.quantity,oi.unit_price
            FROM order_items oi LEFT JOIN products p ON p.id=oi.product_id
            WHERE oi.vendor_id=? ORDER BY oi.order_id DESC,oi.id ASC
          `).bind(vendorId).all();
          orderItems=rows.results||[];
        }
        const paidSales=await env.DB.prepare(`
          SELECT COALESCE(SUM(oi.quantity*oi.unit_price),0) AS total
          FROM order_items oi JOIN orders o ON o.id=oi.order_id
          WHERE oi.vendor_id=? AND LOWER(o.payment_status)='paid' AND LOWER(o.order_status)!='cancelled'
        `).bind(vendorId).first();
        const summary={
          uploaded_products:(products.results||[]).length,
          approved_products:(products.results||[]).filter(x=>x.status==='approved').length,
          pending_products:(products.results||[]).filter(x=>x.status==='pending').length,
          rejected_products:(products.results||[]).filter(x=>x.status==='rejected').length,
          draft_products:(drafts.results||[]).length,
          sold_quantity:(products.results||[]).reduce((n,x)=>n+Number(x.sold_quantity||0),0),
          cancelled_quantity:(products.results||[]).reduce((n,x)=>n+Number(x.cancelled_quantity||0),0),
          order_count:orderIds.length,
          paid_sales:Number(paidSales?.total||0),
          ledger_gross_sales:(ledger.results||[]).reduce((n,x)=>n+Number(x.gross_amount||0),0),
          commission_amount:(ledger.results||[]).reduce((n,x)=>n+Number(x.commission_amount||0),0),
          net_earnings:(ledger.results||[]).reduce((n,x)=>n+Number(x.net_amount||0),0),
          paid_out:(payouts.results||[]).filter(x=>x.status==='paid').reduce((n,x)=>n+Number(x.amount||0),0),
          payout_reserved:(payouts.results||[]).filter(x=>['pending','approved'].includes(x.status)).reduce((n,x)=>n+Number(x.amount||0),0)
        };
        return json({success:true,vendor,summary,products:products.results||[],drafts:drafts.results||[],orders:orders.results||[],order_items:orderItems,ledger:ledger.results||[],payouts:payouts.results||[],profile_history:profileHistory.results||[]});
      }

      // ADMIN: DELIVERY PROFILE MODERATION
      if (url.pathname === "/api/admin/delivery-profiles" && request.method === "GET") {
        if (!(await isAdmin())) return json({success:false,message:"Admin access required"},403);
        const rows = await env.DB.prepare(`SELECT u.id,u.name,u.email,u.phone,d.vehicle_type,d.vehicle_number,d.address,d.approval_status,d.created_at FROM delivery_profiles d JOIN users u ON u.id=d.user_id ORDER BY d.id DESC LIMIT 100`).all();
        return json({success:true,delivery_profiles:rows.results||[]});
      }
      const deliveryApprovalMatch = url.pathname.match(/^\/api\/admin\/delivery-profiles\/(\d+)\/status$/);
      if (deliveryApprovalMatch && request.method === "PATCH") {
        if (!(await isAdmin())) return json({success:false,message:"Admin access required"},403);
        const body = await readJson(request); const status = String(body.status||"");
        if (!["approved","rejected","pending"].includes(status)) return json({success:false,message:"Invalid approval status"},400);
        const riderId=Number(deliveryApprovalMatch[1]);
        const before=await env.DB.prepare("SELECT vehicle_type,vehicle_number,address,approval_status FROM delivery_profiles WHERE user_id=?").bind(riderId).first();
        const updated = await env.DB.prepare("UPDATE delivery_profiles SET approval_status=? WHERE user_id=? RETURNING *").bind(status,riderId).first();
        if (!updated) return json({success:false,message:"Delivery profile not found"},404);
        if(before && before.approval_status!==updated.approval_status){
          const actor=await readAuthToken();
          await env.DB.prepare(`
            INSERT INTO account_profile_history(user_id,profile_role,event_type,before_json,after_json,actor_user_id,occurred_at)
            VALUES(?,'delivery_man','profile_updated',?,?,?,datetime('now'))
          `).bind(riderId,JSON.stringify(before),JSON.stringify({vehicle_type:updated.vehicle_type,vehicle_number:updated.vehicle_number,address:updated.address,approval_status:updated.approval_status}),actor?.sub||null).run();
        }
        return json({success:true,delivery_profile:updated});
      }

      // ADMIN: MINIMAL ORDER/RIDER OPTIONS FOR USERS WITH DELIVERY ASSIGNMENT PERMISSION.
      // This avoids requiring broad orders.view or riders.manage permissions just to assign a rider.
      if (url.pathname === "/api/admin/delivery-assignment-options" && request.method === "GET") {
        if (!(await isAdmin())) return json({success:false,message:"Delivery assignment permission required"},403);
        const orders = await env.DB.prepare(`
          SELECT o.id,o.order_status,o.delivery_man_id,u.name AS buyer_name
          FROM orders o
          JOIN users u ON u.id=o.buyer_id
          WHERE o.order_status='shipped'
          ORDER BY o.id DESC LIMIT 100
        `).all();
        const riders = await env.DB.prepare(`
          SELECT u.id,u.name,d.approval_status
          FROM users u
          JOIN delivery_profiles d ON d.user_id=u.id
          WHERE u.role='delivery_man' AND d.approval_status='approved'
          ORDER BY u.name COLLATE NOCASE ASC,u.id ASC
          LIMIT 200
        `).all();
        return json({success:true,orders:orders.results||[],delivery_profiles:riders.results||[]});
      }

      // ADMIN: ASSIGN DELIVERY PERSON
      if (url.pathname === "/api/admin/orders/assign-delivery" && request.method === "POST") {
        if (!(await isAdmin())) return json({success:false,message:"Admin access required"},403);
        const adminAuth=await readAuthToken();
        const body = await readJson(request); const orderId=Number(body.order_id); const deliveryId=Number(body.delivery_man_id);
        if (!Number.isInteger(orderId)||orderId<1||!Number.isInteger(deliveryId)||deliveryId<1) return json({success:false,message:"Valid order_id and delivery_man_id required"},400);
        const approved = await env.DB.prepare(`SELECT u.id FROM users u JOIN delivery_profiles d ON d.user_id=u.id WHERE u.id=? AND u.role='delivery_man' AND d.approval_status='approved'`).bind(deliveryId).first();
        if (!approved) return json({success:false,message:"Approved delivery account not found"},404);
        const previous = await env.DB.prepare("SELECT delivery_man_id FROM orders WHERE id=? AND order_status='shipped'").bind(orderId).first();
        if (!previous) return json({success:false,message:"Order not found or cannot be assigned"},404);
        const order = await env.DB.prepare("UPDATE orders SET delivery_man_id=?, delivery_acceptance_status='pending', delivery_accepted_at=NULL WHERE id=? AND order_status='shipped' RETURNING *").bind(deliveryId,orderId).first();
        if (!order) return json({success:false,message:"Order not found or cannot be assigned"},404);
        const previousRiderId=previous.delivery_man_id==null?null:Number(previous.delivery_man_id);
        const eventType=previousRiderId&&previousRiderId!==deliveryId?"rider_reassigned":"rider_assigned";
        await env.DB.prepare(`
          INSERT INTO delivery_audit_events
            (order_id,delivery_man_id,actor_user_id,actor_role,event_type,previous_value,new_value,details_json)
          VALUES(?,?,?,'admin',?,?,?,?)
        `).bind(orderId,deliveryId,adminAuth.sub,eventType,previousRiderId===null?null:String(previousRiderId),String(deliveryId),JSON.stringify({source:"admin_assignment"})).run();
        return json({success:true,message:"Delivery assigned",order});
      }

      // DELIVERY PERSON: ASSIGNED ORDERS AND STATUS
      if (url.pathname === "/api/delivery/orders" && request.method === "GET") {
        const auth=await readAuthToken(); if(!auth||auth.role!=="delivery_man") return json({success:false,message:"Delivery account login required"},401);
        const profile=await env.DB.prepare("SELECT approval_status FROM delivery_profiles WHERE user_id=?").bind(auth.sub).first();
        if(!profile||profile.approval_status!=="approved") return json({success:false,message:"Delivery account is not approved"},403);
        const rows=await env.DB.prepare("SELECT o.*,u.name AS buyer_name FROM orders o JOIN users u ON u.id=o.buyer_id WHERE o.delivery_man_id=? ORDER BY o.id DESC LIMIT 100").bind(auth.sub).all();
        return json({success:true,orders:rows.results||[]});
      }
      // A rider must explicitly accept an assigned, shipped order before pickup.
      const deliveryAcceptMatch=url.pathname.match(/^\/api\/delivery\/orders\/(\d+)\/accept$/);
      if(deliveryAcceptMatch&&request.method==="POST"){
        const auth=await readAuthToken();
        if(!auth||auth.role!=="delivery_man") return json({success:false,message:"Delivery account login required"},401);
        const profile=await env.DB.prepare("SELECT approval_status FROM delivery_profiles WHERE user_id=?").bind(auth.sub).first();
        if(!profile||profile.approval_status!=="approved") return json({success:false,message:"Delivery account is not approved"},403);
        const orderId=Number(deliveryAcceptMatch[1]);
        if(!Number.isInteger(orderId)||orderId<1) return json({success:false,message:"Invalid order ID"},400);
        const accepted=await env.DB.prepare(`
          UPDATE orders
          SET delivery_acceptance_status='accepted',delivery_accepted_at=CURRENT_TIMESTAMP
          WHERE id=? AND delivery_man_id=? AND order_status='shipped'
            AND delivery_acceptance_status='pending'
          RETURNING *
        `).bind(orderId,auth.sub).first();
        if(accepted) return json({success:true,message:"Delivery order accepted",order:accepted},200);
        const existing=await env.DB.prepare(`
          SELECT * FROM orders WHERE id=? AND delivery_man_id=?
            AND order_status='shipped' AND delivery_acceptance_status='accepted'
        `).bind(orderId,auth.sub).first();
        if(existing) return json({success:true,message:"Delivery order was already accepted",order:existing,already_accepted:true});
        return json({success:false,message:"Assigned order not found or cannot be accepted"},409);
      }

      const deliveryStatusMatch=url.pathname.match(/^\/api\/delivery\/orders\/(\d+)\/status$/);
      if(deliveryStatusMatch&&request.method==="PATCH"){
        const auth=await readAuthToken();
        if(!auth||auth.role!=="delivery_man") return json({success:false,message:"Delivery account login required"},401);
        const profile=await env.DB.prepare("SELECT approval_status FROM delivery_profiles WHERE user_id=?").bind(auth.sub).first();
        if(!profile||profile.approval_status!=="approved") return json({success:false,message:"Delivery account is not approved"},403);
        const body=await readJson(request);
        const status=String(body.status||"");
        if(!["picked_up","out_for_delivery","delivered"].includes(status)) return json({success:false,message:"Invalid delivery status"},400);
        const allowedFrom={picked_up:"shipped",out_for_delivery:"picked_up",delivered:"out_for_delivery"};
        const orderId=Number(deliveryStatusMatch[1]);
        if(!Number.isInteger(orderId)||orderId<1) return json({success:false,message:"Invalid order ID"},400);

        if(status==="delivered"){
          const results=await env.DB.batch([
            env.DB.prepare(`
              UPDATE orders
              SET order_status='delivered', delivered_at=CURRENT_TIMESTAMP
              WHERE id=? AND delivery_man_id=? AND order_status='out_for_delivery'
              RETURNING *
            `).bind(orderId,auth.sub),
            env.DB.prepare(`
              INSERT OR IGNORE INTO delivery_commissions
                (order_id,delivery_man_id,order_amount,commission_rate,commission_amount,earned_at,record_source)
              SELECT o.id,o.delivery_man_id,o.total_amount,0,20.00,o.delivered_at,'live'
              FROM orders o JOIN rider_commission_policies p ON p.is_active=1
              WHERE o.id=? AND o.delivery_man_id=? AND o.order_status='delivered'
                AND o.delivered_at IS NOT NULL AND o.delivered_at>=p.effective_at
            `).bind(orderId,auth.sub),
            env.DB.prepare(`
              INSERT OR IGNORE INTO delivery_commission_details
                (commission_id,policy_version,base_commission_amount,distance_km,distance_addon_amount,distance_status)
              SELECT c.id,p.policy_version,20.00,NULL,0,'review'
              FROM delivery_commissions c JOIN rider_commission_policies p ON p.is_active=1
              WHERE c.order_id=? AND c.delivery_man_id=? AND c.commission_rate=0 AND c.earned_at>=p.effective_at
            `).bind(orderId,auth.sub)
          ]);
          const updated=results?.[0]?.results?.[0] || null;
          if(updated){
            await env.DB.prepare(`
              INSERT INTO delivery_audit_events
                (order_id,delivery_man_id,actor_user_id,actor_role,event_type,previous_value,new_value,details_json)
              VALUES(?,?,?,'delivery_man','delivery_status_changed','out_for_delivery','delivered',?)
            `).bind(orderId,Number(auth.sub),Number(auth.sub),JSON.stringify({source:"rider_status_update"})).run();
          }
          if(!updated){
            const existing=await env.DB.prepare(
              "SELECT * FROM orders WHERE id=? AND delivery_man_id=? AND order_status='delivered'"
            ).bind(orderId,auth.sub).first();
            if(!existing) return json({success:false,message:"Assigned order not found or status transition is not allowed"},409);
            if(existing.delivered_at){
              await env.DB.prepare(`
                INSERT OR IGNORE INTO delivery_commissions
                  (order_id,delivery_man_id,order_amount,commission_rate,commission_amount,earned_at,record_source)
                SELECT ?,?,?,0,20.00,?,'live'
                WHERE EXISTS(SELECT 1 FROM rider_commission_policies WHERE is_active=1 AND effective_at<=?)
              `).bind(orderId,auth.sub,existing.total_amount,existing.delivered_at,existing.delivered_at).run();
              await env.DB.prepare(`
                INSERT OR IGNORE INTO delivery_commission_details
                  (commission_id,policy_version,base_commission_amount,distance_km,distance_addon_amount,distance_status)
                SELECT c.id,p.policy_version,20.00,NULL,0,'review'
                FROM delivery_commissions c JOIN rider_commission_policies p ON p.is_active=1
                WHERE c.order_id=? AND c.delivery_man_id=? AND c.commission_rate=0 AND c.earned_at>=p.effective_at
              `).bind(orderId,auth.sub).run();
            }
            return json({success:true,message:"Order was already delivered",delivery_status:"delivered",order:existing,already_delivered:true});
          }
          const earned=await env.DB.prepare("SELECT commission_amount FROM delivery_commissions WHERE order_id=? AND delivery_man_id=?").bind(orderId,auth.sub).first();
          return json({success:true,delivery_status:"delivered",order:updated,commission_amount:Number(earned?.commission_amount||0),commission_policy:"OB-RIDER-2026-01"});
        }

        const updated=status==="picked_up"
          ? await env.DB.prepare(
              "UPDATE orders SET order_status='picked_up' WHERE id=? AND delivery_man_id=? AND order_status='shipped' AND delivery_acceptance_status='accepted' RETURNING *"
            ).bind(orderId,auth.sub).first()
          : await env.DB.prepare(
              "UPDATE orders SET order_status=? WHERE id=? AND delivery_man_id=? AND order_status=? RETURNING *"
            ).bind(status,orderId,auth.sub,allowedFrom[status]).first();
        if(!updated) return json({success:false,message:"Assigned order not found or status transition is not allowed"},409);
        await env.DB.prepare(`
          INSERT INTO delivery_audit_events
            (order_id,delivery_man_id,actor_user_id,actor_role,event_type,previous_value,new_value,details_json)
          VALUES(?,?,?,'delivery_man','delivery_status_changed',?,?,?)
        `).bind(orderId,Number(auth.sub),Number(auth.sub),allowedFrom[status],status,JSON.stringify({source:"rider_status_update"})).run();
        return json({success:true,delivery_status:status,order:updated});
      }

      // ADMIN: RIDER OPERATIONS DIRECTORY WITH GLOBAL COUNTS AND PAGINATION
      if(url.pathname==="/api/admin/riders"&&request.method==="GET"){
        if(!(await hasRiderWorkspaceAccess())) return json({success:false,message:"Rider workspace access required"},403);
        const q=String(url.searchParams.get("q")||"").trim().slice(0,80);
        const status=String(url.searchParams.get("status")||"").trim().slice(0,20);
        const page=Math.max(1,Math.min(100000,Number(url.searchParams.get("page")||1)));
        const limit=Math.max(10,Math.min(100,Number(url.searchParams.get("limit")||25)));
        const offset=(page-1)*limit;
        const allowedStatuses=new Set(["pending","approved","rejected"]);
        if(status&&!allowedStatuses.has(status)) return json({success:false,message:"Invalid rider approval filter"},400);
        const clauses=["u.role='delivery_man'"];
        const params=[];
        if(status){clauses.push("d.approval_status=?");params.push(status)}
        if(q){
          clauses.push("(instr(lower(COALESCE(u.name,'')),lower(?))>0 OR instr(lower(COALESCE(u.email,'')),lower(?))>0 OR instr(lower(COALESCE(u.phone,'')),lower(?))>0 OR CAST(u.id AS TEXT)=? OR instr(lower(COALESCE(d.vehicle_number,'')),lower(?))>0)");
          params.push(q,q,q,q,q);
        }
        const where=clauses.join(" AND ");
        const total=await env.DB.prepare("SELECT COUNT(*) AS n FROM users u JOIN delivery_profiles d ON d.user_id=u.id WHERE "+where).bind(...params).first();
        const summary=await env.DB.prepare(`
          SELECT COUNT(*) AS total,
            SUM(CASE WHEN d.approval_status='pending' THEN 1 ELSE 0 END) AS pending,
            SUM(CASE WHEN d.approval_status='approved' THEN 1 ELSE 0 END) AS approved,
            SUM(CASE WHEN d.approval_status='rejected' THEN 1 ELSE 0 END) AS rejected
          FROM users u JOIN delivery_profiles d ON d.user_id=u.id
          WHERE u.role='delivery_man'
        `).first();
        const rows=await env.DB.prepare(`
          SELECT u.id AS delivery_man_id,u.name,u.email,u.phone,
            d.vehicle_type,d.vehicle_number,d.address,d.approval_status,d.created_at
          FROM users u JOIN delivery_profiles d ON d.user_id=u.id
          WHERE ${where}
          ORDER BY CASE d.approval_status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END,
            d.created_at DESC,u.id DESC
          LIMIT ? OFFSET ?
        `).bind(...params,limit,offset).all();
        return json({success:true,riders:rows.results||[],summary:summary||{},pagination:{page,limit,total:Number(total?.n||0),pages:Math.ceil(Number(total?.n||0)/limit)}});
      }

      const riderDetailMatch=url.pathname.match(/^\/api\/admin\/riders\/(\d+)\/details$/);
      if(riderDetailMatch&&request.method==="GET"){
        const riderId=Number(riderDetailMatch[1]);
        if(!Number.isInteger(riderId)||riderId<1) return json({success:false,message:"Invalid rider ID"},400);
        const section=String(url.searchParams.get("section")||"summary");
        const sectionPermissions={
          summary:"riders.manage",
          deliveries:"riders.manage",
          commissions:"riders.earnings.view",
          payouts:"riders.payout",
          cod:"cod.view",
          audit:"riders.audit.view"
        };
        if(!Object.prototype.hasOwnProperty.call(sectionPermissions,section)){
          return json({success:false,message:"Invalid rider detail section"},400);
        }
        if(!(await isAdmin(sectionPermissions[section]))) return json({success:false,message:"Permission denied for rider section"},403);

        const rider=await env.DB.prepare(`
          SELECT u.id AS delivery_man_id,u.name,d.approval_status
          FROM users u JOIN delivery_profiles d ON d.user_id=u.id
          WHERE u.id=? AND u.role='delivery_man'
        `).bind(riderId).first();
        if(!rider) return json({success:false,message:"Rider not found"},404);

        const page=Math.max(1,Number(url.searchParams.get("page")||1));
        const limit=Math.min(50,Math.max(1,Number(url.searchParams.get("limit")||10)));
        const offset=(page-1)*limit;
        const status=String(url.searchParams.get("status")||"").slice(0,32);
        const from=String(url.searchParams.get("from")||"").slice(0,10);
        const to=String(url.searchParams.get("to")||"").slice(0,10);
        const pageResult=(records,total)=>({success:true,rider,section,records,pagination:{page,limit,total:Number(total?.n||0),pages:Math.ceil(Number(total?.n||0)/limit)}});

        if(section==="summary"){
          const summary=await env.DB.prepare(`
            SELECT COUNT(*) AS total_assigned,
              SUM(CASE WHEN order_status='delivered' THEN 1 ELSE 0 END) AS completed,
              SUM(CASE WHEN order_status='cancelled' THEN 1 ELSE 0 END) AS cancelled,
              SUM(CASE WHEN order_status NOT IN ('delivered','cancelled') THEN 1 ELSE 0 END) AS remaining
            FROM orders WHERE delivery_man_id=?
          `).bind(riderId).first();
          return json({success:true,rider,section,summary:summary||{}});
        }
        if(section==="deliveries"){
          const clauses=["o.delivery_man_id=?"];const params=[riderId];
          if(status){clauses.push("o.order_status=?");params.push(status)}
          if(from){clauses.push("date(COALESCE(o.delivered_at,o.created_at),'+6 hours')>=date(?)");params.push(from)}
          if(to){clauses.push("date(COALESCE(o.delivered_at,o.created_at),'+6 hours')<=date(?)");params.push(to)}
          const where=clauses.join(" AND ");
          const total=await env.DB.prepare("SELECT COUNT(*) AS n FROM orders o WHERE "+where).bind(...params).first();
          const rows=await env.DB.prepare(`
            SELECT o.id AS order_id,o.order_status,o.created_at,o.delivered_at,o.total_amount,
              o.delivery_address,o.phone,u.name AS customer_name
            FROM orders o JOIN users u ON u.id=o.buyer_id
            WHERE ${where} ORDER BY o.id DESC LIMIT ? OFFSET ?
          `).bind(...params,limit,offset).all();
          return json(pageResult(rows.results||[],total));
        }
        if(section==="cod"){
          const total=await env.DB.prepare("SELECT COUNT(*) AS n FROM delivery_collections WHERE delivery_man_id=?").bind(riderId).first();
          const rows=await env.DB.prepare("SELECT id,order_id,amount,collection_status,collected_at FROM delivery_collections WHERE delivery_man_id=? ORDER BY id DESC LIMIT ? OFFSET ?").bind(riderId,limit,offset).all();
          const money=await env.DB.prepare(`
            SELECT COALESCE(SUM(amount),0) AS cod_collected,
              COALESCE(SUM(CASE WHEN collection_status IN ('submitted','verified') THEN amount ELSE 0 END),0) AS cod_submitted,
              COALESCE(SUM(CASE WHEN collection_status='verified' THEN amount ELSE 0 END),0) AS cod_verified
            FROM delivery_collections WHERE delivery_man_id=?
          `).bind(riderId).first();
          return json({...pageResult(rows.results||[],total),money:money||{}});
        }
        if(section==="commissions"){
          const total=await env.DB.prepare("SELECT COUNT(*) AS n FROM delivery_commissions WHERE delivery_man_id=?").bind(riderId).first();
          const rows=await env.DB.prepare(`
            SELECT c.*,d.policy_version,d.base_commission_amount,d.distance_km,d.distance_addon_amount,d.distance_source,d.distance_status,
              o.created_at AS order_created_at,o.delivered_at,
              CASE WHEN EXISTS(SELECT 1 FROM delivery_payout_items i WHERE i.commission_id=c.id) THEN 1 ELSE 0 END AS is_paid
            FROM delivery_commissions c
            LEFT JOIN delivery_commission_details d ON d.commission_id=c.id
            JOIN orders o ON o.id=c.order_id
            WHERE c.delivery_man_id=? ORDER BY c.id DESC LIMIT ? OFFSET ?
          `).bind(riderId,limit,offset).all();
          const money=await env.DB.prepare(`
            SELECT COALESCE(SUM(commission_amount),0) AS earned,
              COALESCE((SELECT SUM(i.amount) FROM delivery_payout_items i JOIN delivery_payouts p ON p.id=i.payout_id WHERE p.delivery_man_id=?),0) AS paid
            FROM delivery_commissions WHERE delivery_man_id=?
          `).bind(riderId,riderId).first();
          return json({...pageResult(rows.results||[],total),money:money||{}});
        }
        if(section==="payouts"){
          const total=await env.DB.prepare("SELECT COUNT(*) AS n FROM delivery_payouts WHERE delivery_man_id=?").bind(riderId).first();
          const rows=await env.DB.prepare("SELECT p.*,a.name AS admin_name,COUNT(i.id) AS commission_count FROM delivery_payouts p LEFT JOIN users a ON a.id=p.paid_by_admin_id LEFT JOIN delivery_payout_items i ON i.payout_id=p.id WHERE p.delivery_man_id=? GROUP BY p.id ORDER BY p.paid_at DESC LIMIT ? OFFSET ?").bind(riderId,limit,offset).all();
          return json(pageResult(rows.results||[],total));
        }
        if(section==="audit"){
          const total=await env.DB.prepare("SELECT COUNT(*) AS n FROM delivery_audit_events WHERE delivery_man_id=?").bind(riderId).first();
          const rows=await env.DB.prepare("SELECT e.*,a.name AS actor_name FROM delivery_audit_events e LEFT JOIN users a ON a.id=e.actor_user_id WHERE e.delivery_man_id=? ORDER BY e.occurred_at DESC,e.id DESC LIMIT ? OFFSET ?").bind(riderId,limit,offset).all();
          return json(pageResult(rows.results||[],total));
        }
      }

      // ADMIN: DAILY DELIVERY OPERATIONS OVERVIEW (BANGLADESH UTC+6)
      if(url.pathname==="/api/admin/delivery-daily-overview"&&request.method==="GET"){
        if(!(await isAdmin())) return json({success:false,message:"Admin access required"},403);
        const requestedDate=String(url.searchParams.get("date")||"").trim();
        if(requestedDate&&!/^\d{4}-\d{2}-\d{2}$/.test(requestedDate)){
          return json({success:false,message:"Date must use YYYY-MM-DD"},400);
        }
        const day=requestedDate||null;
        const summary=await env.DB.prepare(`
          SELECT
            (SELECT COUNT(*) FROM orders o WHERE o.order_status='delivered' AND date(o.delivered_at,'+6 hours')=COALESCE(?,date('now','+6 hours'))) AS completed_deliveries,
            (SELECT COALESCE(SUM(c.commission_amount),0) FROM delivery_commissions c WHERE date(c.earned_at,'+6 hours')=COALESCE(?,date('now','+6 hours'))) AS commission_earned,
            (SELECT COUNT(*) FROM delivery_audit_events e WHERE e.event_type IN ('rider_assigned','rider_reassigned') AND date(e.occurred_at,'+6 hours')=COALESCE(?,date('now','+6 hours'))) AS rider_assignments,
            (SELECT COALESCE(SUM(c.amount),0) FROM delivery_collections c JOIN orders o ON o.id=c.order_id AND o.delivery_man_id=c.delivery_man_id WHERE o.order_status='delivered' AND LOWER(o.payment_method)='cod' AND o.delivered_at IS NOT NULL AND date(o.delivered_at,'+6 hours')=COALESCE(?,date('now','+6 hours'))) AS cod_collected,
            (SELECT COALESCE(SUM(c.amount),0) FROM delivery_collections c JOIN orders o ON o.id=c.order_id AND o.delivery_man_id=c.delivery_man_id WHERE o.order_status='delivered' AND LOWER(o.payment_method)='cod' AND o.delivered_at IS NOT NULL AND c.collection_status IN ('submitted','verified') AND date(o.delivered_at,'+6 hours')=COALESCE(?,date('now','+6 hours'))) AS cod_submitted,
            (SELECT COALESCE(SUM(c.amount),0) FROM delivery_collections c JOIN orders o ON o.id=c.order_id AND o.delivery_man_id=c.delivery_man_id WHERE o.order_status='delivered' AND LOWER(o.payment_method)='cod' AND o.delivered_at IS NOT NULL AND c.collection_status='verified' AND date(o.delivered_at,'+6 hours')=COALESCE(?,date('now','+6 hours'))) AS cod_verified
        `).bind(day,day,day,day,day,day).first();
        const riders=await env.DB.prepare(`
          SELECT u.id AS delivery_man_id,u.name,u.phone,d.approval_status,
            (SELECT COUNT(*) FROM orders o WHERE o.delivery_man_id=u.id AND o.order_status='delivered' AND date(o.delivered_at,'+6 hours')=COALESCE(?,date('now','+6 hours'))) AS completed_deliveries,
            (SELECT COALESCE(SUM(c.commission_amount),0) FROM delivery_commissions c WHERE c.delivery_man_id=u.id AND date(c.earned_at,'+6 hours')=COALESCE(?,date('now','+6 hours'))) AS commission_earned,
            (SELECT COUNT(*) FROM delivery_audit_events e WHERE e.delivery_man_id=u.id AND e.event_type IN ('rider_assigned','rider_reassigned') AND date(e.occurred_at,'+6 hours')=COALESCE(?,date('now','+6 hours'))) AS assignments,
            (SELECT COALESCE(SUM(c.amount),0) FROM delivery_collections c JOIN orders o ON o.id=c.order_id AND o.delivery_man_id=c.delivery_man_id WHERE c.delivery_man_id=u.id AND o.order_status='delivered' AND LOWER(o.payment_method)='cod' AND o.delivered_at IS NOT NULL AND date(o.delivered_at,'+6 hours')=COALESCE(?,date('now','+6 hours'))) AS cod_collected,
            (SELECT COALESCE(SUM(c.amount),0) FROM delivery_collections c JOIN orders o ON o.id=c.order_id AND o.delivery_man_id=c.delivery_man_id WHERE c.delivery_man_id=u.id AND o.order_status='delivered' AND LOWER(o.payment_method)='cod' AND o.delivered_at IS NOT NULL AND c.collection_status IN ('submitted','verified') AND date(o.delivered_at,'+6 hours')=COALESCE(?,date('now','+6 hours'))) AS cod_submitted,
            (SELECT COALESCE(SUM(c.amount),0) FROM delivery_collections c JOIN orders o ON o.id=c.order_id AND o.delivery_man_id=c.delivery_man_id WHERE c.delivery_man_id=u.id AND o.order_status='delivered' AND LOWER(o.payment_method)='cod' AND o.delivered_at IS NOT NULL AND c.collection_status='verified' AND date(o.delivered_at,'+6 hours')=COALESCE(?,date('now','+6 hours'))) AS cod_verified
          FROM users u JOIN delivery_profiles d ON d.user_id=u.id
          WHERE u.role='delivery_man' AND d.approval_status='approved'
          ORDER BY u.name COLLATE NOCASE ASC,u.id ASC
        `).bind(day,day,day,day,day,day).all();
        return json({success:true,date:day||null,timezone:"Asia/Dhaka",summary:summary||{},riders:riders.results||[]});
      }

      
      // RIDER: PERSONAL HISTORY, EARNINGS AND COD LEDGER
      if(url.pathname==="/api/delivery/history"&&request.method==="GET"){
        const auth=await readAuthToken();
        if(!auth||auth.role!=="delivery_man") return json({success:false,message:"Delivery account login required"},401);
        const profile=await env.DB.prepare("SELECT approval_status FROM delivery_profiles WHERE user_id=?").bind(auth.sub).first();
        if(!profile||profile.approval_status!=="approved") return json({success:false,message:"Delivery account is not approved"},403);

        const summary=await env.DB.prepare(`
          SELECT
            SUM(CASE WHEN delivery_acceptance_status='accepted'
              OR order_status IN ('picked_up','out_for_delivery','delivered') THEN 1 ELSE 0 END) AS total_accepted,
            SUM(CASE WHEN order_status='delivered' THEN 1 ELSE 0 END) AS completed,
            SUM(CASE WHEN (delivery_acceptance_status='accepted'
              OR order_status IN ('picked_up','out_for_delivery','delivered'))
              AND order_status NOT IN ('delivered','cancelled') THEN 1 ELSE 0 END) AS remaining,
            SUM(CASE WHEN order_status='cancelled' THEN 1 ELSE 0 END) AS cancelled
          FROM orders WHERE delivery_man_id=?
        `).bind(auth.sub).first();

        // Legacy commissions may have earned_at=NULL by design. Recover a real
        // delivery timestamp from orders.delivered_at or the immutable delivered audit
        // event; never infer an earning date from order creation or COD collection.
        const commission=await env.DB.prepare(`
          WITH commission_dates AS (
            SELECT c.commission_amount,
              COALESCE(d.base_commission_amount,c.commission_amount) AS base_commission_amount,
              COALESCE(d.distance_addon_amount,0) AS distance_addon_amount,
              COALESCE(NULLIF(c.earned_at,''),NULLIF(o.delivered_at,''),(
                SELECT e.occurred_at
                FROM delivery_audit_events e
                WHERE e.order_id=c.order_id
                  AND e.delivery_man_id=c.delivery_man_id
                  AND e.event_type='delivery_status_changed'
                  AND e.new_value='delivered'
                ORDER BY e.occurred_at DESC,e.id DESC
                LIMIT 1
              )) AS earned_at
            FROM delivery_commissions c
            LEFT JOIN delivery_commission_details d ON d.commission_id=c.id
            LEFT JOIN orders o ON o.id=c.order_id AND o.delivery_man_id=c.delivery_man_id
            WHERE c.delivery_man_id=?
          )
          SELECT
            COALESCE(SUM(commission_amount),0) AS total_earned,
            COALESCE(SUM(base_commission_amount),0) AS base_commission_earned,
            COALESCE(SUM(distance_addon_amount),0) AS distance_addon_earned,
            COALESCE(SUM(CASE WHEN earned_at IS NOT NULL AND date(earned_at,'+6 hours')=date('now','+6 hours') THEN commission_amount ELSE 0 END),0) AS daily_earned,
            COALESCE(SUM(CASE WHEN earned_at IS NOT NULL AND date(earned_at,'+6 hours')>=date('now','+6 hours','-' || ((CAST(strftime('%w','now','+6 hours') AS INTEGER)+6)%7) || ' days') AND date(earned_at,'+6 hours')<=date('now','+6 hours') THEN commission_amount ELSE 0 END),0) AS weekly_earned,
            COALESCE(SUM(CASE WHEN earned_at IS NOT NULL AND strftime('%Y-%m',earned_at,'+6 hours')=strftime('%Y-%m','now','+6 hours') THEN commission_amount ELSE 0 END),0) AS monthly_earned,
            COALESCE(SUM(CASE WHEN earned_at IS NULL THEN commission_amount ELSE 0 END),0) AS undated_earned
          FROM commission_dates
        `).bind(auth.sub).first();

        const bonusTotals=await env.DB.prepare(`
          SELECT COALESCE(SUM(CASE WHEN b.status!='rejected' THEN b.bonus_amount ELSE 0 END),0) AS total_bonus,
            COALESCE(SUM(CASE WHEN b.status='paid' THEN b.bonus_amount ELSE 0 END),0) AS bonus_paid
          FROM rider_weekly_bonuses b WHERE b.delivery_man_id=?
        `).bind(auth.sub).first();
        const payout=await env.DB.prepare(`
          SELECT COALESCE(SUM(i.amount),0) AS total_paid
          FROM delivery_payout_items i JOIN delivery_payouts p ON p.id=i.payout_id
          WHERE p.delivery_man_id=?
        `).bind(auth.sub).first();
        const bonusPayout=await env.DB.prepare("SELECT COALESCE(SUM(amount),0) AS total_paid FROM rider_weekly_bonus_payouts WHERE delivery_man_id=?").bind(auth.sub).first();

        const deliveries=await env.DB.prepare(`
          SELECT o.id AS order_id,o.total_amount,o.order_status,o.delivered_at,o.created_at,
                 o.delivery_address,o.phone,u.name AS buyer_name,
                 c.commission_rate,c.commission_amount,c.record_source,
                 d.base_commission_amount,d.distance_km,d.distance_addon_amount,d.distance_status,d.policy_version
          FROM orders o
          JOIN users u ON u.id=o.buyer_id
          LEFT JOIN delivery_commissions c ON c.order_id=o.id AND c.delivery_man_id=o.delivery_man_id
          LEFT JOIN delivery_commission_details d ON d.commission_id=c.id
          WHERE o.delivery_man_id=? AND o.order_status='delivered'
          ORDER BY COALESCE(o.delivered_at,'') DESC,o.id DESC LIMIT 200
        `).bind(auth.sub).all();

        const cancelledOrders=await env.DB.prepare(`
          SELECT o.id AS order_id,o.order_status,o.cancelled_at,o.created_at,
                 o.delivery_address,o.phone,u.name AS buyer_name
          FROM orders o
          JOIN users u ON u.id=o.buyer_id
          WHERE o.delivery_man_id=? AND o.order_status='cancelled'
          ORDER BY COALESCE(o.cancelled_at,'') DESC,o.id DESC LIMIT 200
        `).bind(auth.sub).all();

        const collections=await env.DB.prepare(`
          SELECT c.id,c.order_id,c.amount,c.collection_status,c.collected_at,
                 o.payment_status,o.delivery_address,o.phone
          FROM delivery_collections c
          JOIN orders o ON o.id=c.order_id
          WHERE c.delivery_man_id=?
          ORDER BY c.id DESC LIMIT 200
        `).bind(auth.sub).all();

        const cod=await env.DB.prepare(`
          SELECT
            COALESCE(SUM(amount),0) AS collected,
            COALESCE(SUM(CASE WHEN collection_status IN ('submitted','verified') THEN amount ELSE 0 END),0) AS submitted,
            COALESCE(SUM(CASE WHEN collection_status='verified' THEN amount ELSE 0 END),0) AS verified,
            COALESCE(SUM(CASE WHEN collection_status='collected' THEN amount ELSE 0 END),0) AS not_yet_submitted,
            COALESCE(SUM(CASE WHEN collection_status='submitted' THEN amount ELSE 0 END),0) AS awaiting_verification
          FROM delivery_collections WHERE delivery_man_id=?
        `).bind(auth.sub).first();

        const commissionEarned=Number(commission?.total_earned||0);
        const bonusEarned=Number(bonusTotals?.total_bonus||0);
        const totalEarned=commissionEarned+bonusEarned;
        const totalPaid=Number(payout?.total_paid||0)+Number(bonusPayout?.total_paid||0);
        return json({
          success:true,
          rider_summary:{
            total_accepted:Number(summary?.total_accepted||0),
            completed:Number(summary?.completed||0),
            remaining:Number(summary?.remaining||0),
            cancelled:Number(summary?.cancelled||0),
            total_commission:totalEarned,
            total_earnings:totalEarned
          },
          earnings:{
            daily:Number(commission?.daily_earned||0),
            weekly:Number(commission?.weekly_earned||0),
            monthly:Number(commission?.monthly_earned||0),
            undated:Number(commission?.undated_earned||0),
            commission_earned:commissionEarned,
            base_commission_earned:Number(commission?.base_commission_earned||0),
            distance_addon_earned:Number(commission?.distance_addon_earned||0),
            weekly_bonus_earned:bonusEarned,
            weekly_bonus_paid:Number(bonusTotals?.bonus_paid||0),
            total_earned:totalEarned,
            amount_paid:totalPaid,
            amount_outstanding:Math.max(0,Math.round((totalEarned-totalPaid)*100)/100)
          },
          cod_summary:cod||{},
          weekly_bonuses:(await env.DB.prepare("SELECT week_start,week_end,completed_deliveries,bonus_amount,status,approved_at FROM rider_weekly_bonuses WHERE delivery_man_id=? ORDER BY week_start DESC LIMIT 26").bind(auth.sub).all()).results||[],
          delivery_history:deliveries.results||[],
          cancelled_orders:cancelledOrders.results||[],
          cod_collection_history:collections.results||[]
        });
      }

      // ADMIN: ALL RIDER ACCOUNTING AND PAYOUT HISTORY
      if(url.pathname==="/api/admin/delivery-earnings"&&request.method==="GET"){
        const canManage=await isAdmin("riders.manage");
        const canEarn=await isAdmin("riders.earnings.view");
        const canPayout=await isAdmin("riders.payout");
        const canSeeCod=await isAdmin("cod.view");
        if(!(canManage||canEarn||canPayout||canSeeCod)){
          return json({success:false,message:"Rider accounting permission required"},403);
        }

        const baseRiders=await env.DB.prepare(`
          SELECT u.id AS delivery_man_id,u.name,d.approval_status
          FROM users u JOIN delivery_profiles d ON d.user_id=u.id
          WHERE u.role='delivery_man'
          ORDER BY u.id DESC
        `).all();
        const riders=(baseRiders.results||[]).map(r=>({...r}));
        const riderIds=riders.map(r=>Number(r.delivery_man_id));

        if(canManage&&riderIds.length){
          const counts=await env.DB.prepare(`
            SELECT u.id AS delivery_man_id,
              COUNT(DISTINCT CASE WHEN o.delivery_acceptance_status='accepted'
                OR o.order_status IN ('picked_up','out_for_delivery','delivered') THEN o.id END) AS total_accepted,
              COUNT(DISTINCT CASE WHEN o.order_status='delivered' THEN o.id END) AS completed,
              COUNT(DISTINCT CASE WHEN (o.delivery_acceptance_status='accepted'
                OR o.order_status IN ('picked_up','out_for_delivery','delivered'))
                AND o.order_status NOT IN ('delivered','cancelled') THEN o.id END) AS remaining
            FROM users u LEFT JOIN orders o ON o.delivery_man_id=u.id
            WHERE u.id IN (${riderIds.map(()=>"?").join(",")})
            GROUP BY u.id
          `).bind(...riderIds).all();
          const byId=new Map((counts.results||[]).map(x=>[Number(x.delivery_man_id),x]));
          riders.forEach(r=>Object.assign(r,byId.get(Number(r.delivery_man_id))||{}));
        }

        let commissions=[],paidCommissionIds=[],payouts=[],collections=[];
        if((canEarn||canPayout)&&riderIds.length){
          const rows=await env.DB.prepare(`
            SELECT c.*,d.policy_version,d.base_commission_amount,d.distance_km,d.distance_addon_amount,d.distance_source,d.distance_status,
              u.name AS delivery_name,o.created_at AS order_created_at,o.delivered_at
            FROM delivery_commissions c
            LEFT JOIN delivery_commission_details d ON d.commission_id=c.id
            JOIN users u ON u.id=c.delivery_man_id
            JOIN orders o ON o.id=c.order_id
            WHERE c.delivery_man_id IN (${riderIds.map(()=>"?").join(",")})
            ORDER BY c.id DESC LIMIT 500
          `).bind(...riderIds).all();
          commissions=rows.results||[];
          if(commissions.length){
            const paid=await env.DB.prepare(`
              SELECT commission_id FROM delivery_payout_items
              WHERE commission_id IN (${commissions.map(()=>"?").join(",")})
              ORDER BY commission_id
            `).bind(...commissions.map(x=>x.id)).all();
            paidCommissionIds=(paid.results||[]).map(row=>row.commission_id);
          }
          const totals=await env.DB.prepare(`
            SELECT c.delivery_man_id,
              COALESCE(SUM(c.commission_amount),0) AS total_earned,
              COALESCE((SELECT SUM(i.amount) FROM delivery_payout_items i JOIN delivery_payouts p ON p.id=i.payout_id WHERE p.delivery_man_id=c.delivery_man_id),0) AS total_paid,
              COALESCE((SELECT SUM(b.bonus_amount) FROM rider_weekly_bonuses b WHERE b.delivery_man_id=c.delivery_man_id AND b.status!='rejected'),0) AS bonus_earned,
              COALESCE((SELECT SUM(bp.amount) FROM rider_weekly_bonus_payouts bp WHERE bp.delivery_man_id=c.delivery_man_id),0) AS bonus_paid
            FROM delivery_commissions c
            WHERE c.delivery_man_id IN (${riderIds.map(()=>"?").join(",")})
            GROUP BY c.delivery_man_id
          `).bind(...riderIds).all();
          const totalById=new Map((totals.results||[]).map(x=>[Number(x.delivery_man_id),x]));
          riders.forEach(r=>{
            const t=totalById.get(Number(r.delivery_man_id))||{};
            r.total_earned=Number(t.total_earned||0)+Number(t.bonus_earned||0);
            r.total_paid=Number(t.total_paid||0)+Number(t.bonus_paid||0);
            r.total_outstanding=Math.max(0,Math.round((r.total_earned-r.total_paid)*100)/100);
          });
        }
        if(canPayout){
          const rows=await env.DB.prepare(`
            SELECT p.*,u.name AS delivery_name,a.name AS admin_name,COUNT(i.id) AS commission_count
            FROM delivery_payouts p JOIN users u ON u.id=p.delivery_man_id
            JOIN users a ON a.id=p.paid_by_admin_id
            LEFT JOIN delivery_payout_items i ON i.payout_id=p.id
            GROUP BY p.id ORDER BY p.id DESC LIMIT 200
          `).all();
          payouts=rows.results||[];
        }
        if(canSeeCod&&riderIds.length){
          const rows=await env.DB.prepare(`
            SELECT c.*,u.name AS delivery_name,o.payment_status AS order_payment_status
            FROM delivery_collections c JOIN users u ON u.id=c.delivery_man_id
            JOIN orders o ON o.id=c.order_id
            WHERE c.delivery_man_id IN (${riderIds.map(()=>"?").join(",")})
            ORDER BY c.id DESC LIMIT 300
          `).bind(...riderIds).all();
          collections=rows.results||[];
          const codTotals=await env.DB.prepare(`
            SELECT delivery_man_id,
              COALESCE(SUM(amount),0) AS cod_collected,
              COALESCE(SUM(CASE WHEN collection_status IN ('submitted','verified') THEN amount ELSE 0 END),0) AS cod_submitted,
              COALESCE(SUM(CASE WHEN collection_status='verified' THEN amount ELSE 0 END),0) AS cod_verified
            FROM delivery_collections
            WHERE delivery_man_id IN (${riderIds.map(()=>"?").join(",")})
            GROUP BY delivery_man_id
          `).bind(...riderIds).all();
          const codById=new Map((codTotals.results||[]).map(x=>[Number(x.delivery_man_id),x]));
          riders.forEach(r=>{
            const c=codById.get(Number(r.delivery_man_id))||{};
            r.cod_collected=Number(c.cod_collected||0);
            r.cod_submitted=Number(c.cod_submitted||0);
            r.cod_verified=Number(c.cod_verified||0);
            r.cod_not_submitted=Math.max(0,Math.round((r.cod_collected-r.cod_submitted)*100)/100);
            r.cod_awaiting_verification=Math.max(0,Math.round((r.cod_submitted-r.cod_verified)*100)/100);
          });
        }
        return json({
          success:true,
          permissions:{manage:canManage,earnings:canEarn||canPayout,payout:canPayout,cod:canSeeCod},
          riders,
          commissions:(canEarn||canPayout)?commissions:[],
          paid_commission_ids:(canEarn||canPayout)?paidCommissionIds:[],
          payouts:canPayout?payouts:[],
          cod_collections:canSeeCod?collections:[]
        });
      }

      // ADMIN: VERIFY DISTANCE AND RECALCULATE ONLY UNPAID NEW-POLICY COMMISSION
      const distanceMatch=url.pathname.match(/^\/api\/admin\/rider-commissions\/(\d+)\/distance$/);
      if(distanceMatch&&request.method==="PATCH"){
        const auth=await readAuthToken();
        if(!auth||!(await isAdmin("riders.manage"))) return json({success:false,message:"Rider management permission required"},403);
        const commissionId=Number(distanceMatch[1]),body=await readJson(request);
        const distance=Number(body.distance_km),source=String(body.distance_source||"admin_verified").trim().slice(0,80);
        if(!Number.isInteger(commissionId)||commissionId<1||!Number.isFinite(distance)||distance<0||distance>500)
          return json({success:false,message:"Valid distance_km between 0 and 500 is required"},400);
        const existing=await env.DB.prepare(`
          SELECT c.id,c.delivery_man_id,d.base_commission_amount
          FROM delivery_commissions c JOIN delivery_commission_details d ON d.commission_id=c.id
          WHERE c.id=? AND d.policy_version='OB-RIDER-2026-01'
            AND NOT EXISTS(SELECT 1 FROM delivery_payout_items i WHERE i.commission_id=c.id)
        `).bind(commissionId).first();
        if(!existing) return json({success:false,message:"New-policy unpaid commission not found"},404);
        const addon=distance<=2?0:distance<=5?5:distance<=8?10:distance<=12?15:20;
        const amount=Math.round((Number(existing.base_commission_amount)+addon)*100)/100;
        await env.DB.batch([
          env.DB.prepare(`
            UPDATE delivery_commission_details SET distance_km=?,distance_addon_amount=?,
              distance_source=?,distance_verified_by=?,distance_verified_at=CURRENT_TIMESTAMP,distance_status='verified'
            WHERE commission_id=?
          `).bind(distance,addon,source,auth.sub,commissionId),
          env.DB.prepare("UPDATE delivery_commissions SET commission_amount=? WHERE id=? AND NOT EXISTS(SELECT 1 FROM delivery_payout_items WHERE commission_id=?)").bind(amount,commissionId,commissionId),
          env.DB.prepare(`
            INSERT INTO delivery_audit_events(delivery_man_id,actor_user_id,actor_role,event_type,new_value,details_json)
            VALUES(?,?,'admin','rider_commission_distance_verified',?,?)
          `).bind(existing.delivery_man_id,auth.sub,String(distance),JSON.stringify({commission_id:commissionId,distance_km:distance,distance_addon:addon,source}))
        ]);
        return json({success:true,commission_id:commissionId,distance_km:distance,distance_addon_amount:addon,commission_amount:amount});
      }

      // ADMIN: GENERATE AND REVIEW COMPLETED-WEEK PERFORMANCE BONUSES
      if(url.pathname==="/api/admin/rider-weekly-bonuses"&&request.method==="GET"){
        const canEarn=await isAdmin("riders.earnings.view"),canManage=await isAdmin("riders.manage");
        if(!canEarn&&!canManage) return json({success:false,message:"Rider earnings permission required"},403);
        await env.DB.prepare(`
          INSERT OR IGNORE INTO rider_weekly_bonuses
            (delivery_man_id,week_start,week_end,completed_deliveries,bonus_amount,status)
          SELECT c.delivery_man_id,
            date(o.delivered_at,'+6 hours','-' || ((CAST(strftime('%w',o.delivered_at,'+6 hours') AS INTEGER)+6)%7) || ' days'),
            date(date(o.delivered_at,'+6 hours','-' || ((CAST(strftime('%w',o.delivered_at,'+6 hours') AS INTEGER)+6)%7) || ' days'),'+6 days'),
            COUNT(*),CASE WHEN COUNT(*)>=35 THEN 250 WHEN COUNT(*)>=20 THEN 125 WHEN COUNT(*)>=10 THEN 50 ELSE 0 END,'pending'
          FROM delivery_commission_details d
          JOIN delivery_commissions c ON c.id=d.commission_id
          JOIN orders o ON o.id=c.order_id AND o.delivery_man_id=c.delivery_man_id
          WHERE d.policy_version='OB-RIDER-2026-01' AND o.order_status='delivered'
          GROUP BY c.delivery_man_id,date(o.delivered_at,'+6 hours','-' || ((CAST(strftime('%w',o.delivered_at,'+6 hours') AS INTEGER)+6)%7) || ' days')
          HAVING COUNT(*)>=10 AND date(o.delivered_at,'+6 hours','-' || ((CAST(strftime('%w',o.delivered_at,'+6 hours') AS INTEGER)+6)%7) || ' days') <
            date('now','+6 hours','-' || ((CAST(strftime('%w','now','+6 hours') AS INTEGER)+6)%7) || ' days')
        `).run();
        const rows=await env.DB.prepare(`
          SELECT b.*,u.name AS rider_name,p.payment_method,p.transaction_reference,p.paid_at,
            COALESCE((SELECT SUM(amount) FROM delivery_collections c WHERE c.delivery_man_id=b.delivery_man_id AND c.collection_status!='verified'),0) AS cod_unsubmitted
          FROM rider_weekly_bonuses b JOIN users u ON u.id=b.delivery_man_id
          LEFT JOIN rider_weekly_bonus_payouts p ON p.bonus_id=b.id
          ORDER BY b.week_start DESC,b.id DESC LIMIT 500
        `).all();
        return json({success:true,bonuses:rows.results||[]});
      }

      const weeklyBonusStatusMatch=url.pathname.match(/^\/api\/admin\/rider-weekly-bonuses\/(\d+)\/status$/);
      if(weeklyBonusStatusMatch&&request.method==="PATCH"){
        const auth=await readAuthToken();
        if(!auth||!(await isAdmin("riders.manage"))) return json({success:false,message:"Rider management permission required"},403);
        const id=Number(weeklyBonusStatusMatch[1]),body=await readJson(request),status=String(body.status||"");
        if(!["approved","rejected"].includes(status)) return json({success:false,message:"Status must be approved or rejected"},400);
        const bonus=await env.DB.prepare("SELECT * FROM rider_weekly_bonuses WHERE id=? AND status='pending'").bind(id).first();
        if(!bonus) return json({success:false,message:"Pending weekly bonus not found"},404);
        if(status==="approved"){
          const cod=await env.DB.prepare("SELECT COALESCE(SUM(amount),0) AS outstanding FROM delivery_collections WHERE delivery_man_id=? AND collection_status!='verified'").bind(bonus.delivery_man_id).first();
          if(Number(cod?.outstanding||0)>0) return json({success:false,message:"Rider has COD not yet submitted; weekly bonus remains pending"},409);
        }
        const reason=String(body.reason||"").trim().slice(0,300);
        if(status==="rejected"&&!reason) return json({success:false,message:"Rejection reason is required"},400);
        const updated=await env.DB.prepare(`
          UPDATE rider_weekly_bonuses SET status=?,approved_by_admin_id=?,approved_at=CURRENT_TIMESTAMP,rejection_reason=?
          WHERE id=? AND status='pending' RETURNING *
        `).bind(status,auth.sub,status==="rejected"?reason:null,id).first();
        await env.DB.prepare(`
          INSERT INTO delivery_audit_events(delivery_man_id,actor_user_id,actor_role,event_type,new_value,details_json)
          VALUES(?,?,'admin','rider_weekly_bonus_reviewed',?,?)
        `).bind(bonus.delivery_man_id,auth.sub,status,JSON.stringify({bonus_id:id,reason})).run();
        return json({success:true,bonus:updated});
      }

      // ADMIN: RECORD REAL PAYMENT OF AN APPROVED WEEKLY BONUS
      if(url.pathname==="/api/admin/rider-weekly-bonus-payouts"&&request.method==="POST"){
        const auth=await readAuthToken();
        if(!auth||!(await isAdmin("riders.payout"))) return json({success:false,message:"Rider payout permission required"},403);
        const body=await readJson(request),bonusId=Number(body.bonus_id),method=String(body.payment_method||""),reference=String(body.transaction_reference||"").trim();
        if(!Number.isInteger(bonusId)||bonusId<1||body.confirm_payment!==true) return json({success:false,message:"Bonus ID and real-payment confirmation are required"},400);
        if(!["bank","bkash","nagad","rocket","cash"].includes(method)||reference.length<3||reference.length>120) return json({success:false,message:"Valid payment method and reference are required"},400);
        const bonus=await env.DB.prepare("SELECT * FROM rider_weekly_bonuses WHERE id=? AND status='approved'").bind(bonusId).first();
        if(!bonus) return json({success:false,message:"Approved unpaid bonus not found"},404);
        const existingPayout=await env.DB.prepare("SELECT * FROM rider_weekly_bonus_payouts WHERE bonus_id=?").bind(bonusId).first();
        if(existingPayout) return json({success:false,message:"This weekly bonus has already been paid",payout:existingPayout},409);
        const payoutRandom=new Uint32Array(2);crypto.getRandomValues(payoutRandom);
        const payoutId=(payoutRandom[0]&0x001fffff)*4294967296+payoutRandom[1];
        const statements=[
          env.DB.prepare(`
            INSERT INTO rider_weekly_bonus_payouts(id,delivery_man_id,bonus_id,amount,payment_method,transaction_reference,paid_by_admin_id,paid_at)
            VALUES(?,?,?,?,?,?,?,CURRENT_TIMESTAMP)
          `).bind(payoutId,bonus.delivery_man_id,bonusId,bonus.bonus_amount,method,reference,auth.sub),
          env.DB.prepare("UPDATE rider_weekly_bonuses SET status='paid' WHERE id=? AND status='approved'").bind(bonusId),
          env.DB.prepare(`
            INSERT INTO delivery_audit_events(delivery_man_id,actor_user_id,actor_role,event_type,new_value,details_json)
            VALUES(?,?,'admin','rider_weekly_bonus_paid',?,?)
          `).bind(bonus.delivery_man_id,auth.sub,String(bonus.bonus_amount),JSON.stringify({bonus_id:bonusId,payout_id:payoutId,method,reference}))
        ];
        await env.DB.batch(statements);
        const inserted=await env.DB.prepare("SELECT * FROM rider_weekly_bonus_payouts WHERE id=? AND bonus_id=?").bind(payoutId,bonusId).first();
        if(!inserted) return json({success:false,message:"Weekly bonus payout could not be verified"},409);
        return json({success:true,payout:inserted},201);
      }

      // ADMIN: RECORD A REAL, ADMIN-CONFIRMED RIDER PAYOUT
      if(url.pathname==="/api/admin/delivery-payouts"&&request.method==="POST"){
        const adminAuth=await readAuthToken();
        if(!adminAuth||!(await isAdmin("riders.payout"))) return json({success:false,message:"Rider payout permission required"},403);
        const body=await readJson(request);
        const riderId=Number(body.delivery_man_id);
        const ids=Array.isArray(body.commission_ids)?body.commission_ids.map(Number):[];
        const method=String(body.payment_method||"").trim();
        const reference=String(body.transaction_reference||"").trim();
        if(!Number.isInteger(riderId)||riderId<1||ids.length<1||ids.length>100||
           ids.some(id=>!Number.isInteger(id)||id<1)||new Set(ids).size!==ids.length){
          return json({success:false,message:"Valid rider and unique commission_ids are required"},400);
        }
        if(body.confirm_payment!==true) return json({success:false,message:"Admin must explicitly confirm that the real payment has been made"},400);
        const allowedPaymentMethods=new Set(["bank","bkash","nagad","rocket","cash"]);
        if(!allowedPaymentMethods.has(method)||reference.length<3||reference.length>120){
          return json({success:false,message:"Select a supported payment method and provide a valid transaction reference"},400);
        }
        const rider=await env.DB.prepare(
          "SELECT id FROM users WHERE id=? AND role='delivery_man'"
        ).bind(riderId).first();
        if(!rider) return json({success:false,message:"Delivery account not found"},404);

        const placeholders=ids.map(()=>"?").join(",");
        const selected=await env.DB.prepare(`
          SELECT c.id,c.delivery_man_id,c.commission_amount
          FROM delivery_commissions c
          WHERE c.delivery_man_id=? AND c.id IN (${placeholders})
            AND NOT EXISTS(SELECT 1 FROM delivery_payout_items i WHERE i.commission_id=c.id)
            AND (
              NOT EXISTS(SELECT 1 FROM delivery_commission_details d WHERE d.commission_id=c.id)
              OR EXISTS(SELECT 1 FROM delivery_commission_details d WHERE d.commission_id=c.id AND d.distance_status='verified')
            )
        `).bind(riderId,...ids).all();
        const rows=selected.results||[];
        if(rows.length!==ids.length) return json({success:false,message:"One or more commissions are invalid, belong to another rider, or have already been paid"},409);
        const amount=Math.round(rows.reduce((sum,row)=>sum+Number(row.commission_amount),0)*100)/100;
        if(!(amount>0)) return json({success:false,message:"Payout amount must be greater than zero"},400);

        // Generate a safe integer payout ID so every item references the same
        // payout header; do not rely on last_insert_rowid() between D1 statements.
        const payoutRandom=new Uint32Array(2);
        crypto.getRandomValues(payoutRandom);
        const payoutId=(payoutRandom[0]&0x001fffff)*4294967296+payoutRandom[1];
        const idCollision=await env.DB.prepare("SELECT id FROM delivery_payouts WHERE id=?").bind(payoutId).first();
        if(idCollision) return json({success:false,message:"Please retry payout creation"},409);

        const statements=[
          env.DB.prepare(`
            INSERT INTO delivery_payouts
              (id,delivery_man_id,amount,payment_method,transaction_reference,notes,paid_by_admin_id,paid_at)
            VALUES(?,?,?,?,?,?,?,CURRENT_TIMESTAMP)
          `).bind(payoutId,riderId,amount,method,reference,String(body.notes||"").slice(0,500),adminAuth.sub)
        ];
        for(const id of ids){
          statements.push(env.DB.prepare(`
            INSERT INTO delivery_payout_items(payout_id,commission_id,amount)
            VALUES(
              ?,
              ?,
              (SELECT c.commission_amount FROM delivery_commissions c
               WHERE c.id=? AND c.delivery_man_id=?
                 AND NOT EXISTS(SELECT 1 FROM delivery_payout_items x WHERE x.commission_id=c.id))
            )
          `).bind(payoutId,id,id,riderId));
        }
        // Keep the payout header, commission items and immutable audit event atomic.
        statements.push(env.DB.prepare(`
          INSERT INTO delivery_audit_events
            (delivery_man_id,actor_user_id,actor_role,event_type,new_value,details_json)
          VALUES(?,?,'admin','rider_payout_recorded',?,?)
        `).bind(riderId,adminAuth.sub,String(amount),JSON.stringify({payout_id:payoutId,commission_ids:ids,method,reference})));
        await env.DB.batch(statements);
        const payout=await env.DB.prepare(`
          SELECT p.*,u.name AS delivery_name,a.name AS admin_name,
                 (SELECT COUNT(*) FROM delivery_payout_items i WHERE i.payout_id=p.id) AS commission_count
          FROM delivery_payouts p
          JOIN users u ON u.id=p.delivery_man_id
          JOIN users a ON a.id=p.paid_by_admin_id
          WHERE p.id=? AND p.delivery_man_id=? AND p.paid_by_admin_id=? AND p.transaction_reference=?
          LIMIT 1
        `).bind(payoutId,riderId,adminAuth.sub,reference).first();
        if(!payout||Number(payout.commission_count)!==ids.length){
          return json({success:false,message:"Payout record could not be verified"},409);
        }
        return json({success:true,message:"Admin-confirmed rider payout recorded",payout},201);
      }
// DELIVERY PERSON: RECORD COD COLLECTION
      if(url.pathname==="/api/delivery/collections"&&request.method==="POST"){
        const auth=await readAuthToken(); if(!auth||auth.role!=="delivery_man") return json({success:false,message:"Delivery account login required"},401);
        const profile=await env.DB.prepare("SELECT approval_status FROM delivery_profiles WHERE user_id=?").bind(auth.sub).first();
        if(!profile||profile.approval_status!=="approved") return json({success:false,message:"Delivery account is not approved"},403);
        const body=await readJson(request); const orderId=Number(body.order_id); const amount=Number(body.amount);
        if(!Number.isInteger(orderId)||orderId<1||!Number.isFinite(amount)||amount<=0) return json({success:false,message:"Valid order_id and amount required"},400);
        // IDEMPOTENCY: Return an existing matching COD collection before
        // checking whether the order is still unpaid.
        const existingCollection = await env.DB.prepare(
          "SELECT * FROM delivery_collections WHERE order_id=?"
        ).bind(orderId).first();

        if (existingCollection) {
          if (Number(existingCollection.delivery_man_id) !== Number(auth.sub)) {
            return json({success:false,message:"Assigned order not found"},404);
          }

          if (Math.abs(Number(existingCollection.amount)-amount) > 0.01 ||
              existingCollection.collection_status === "rejected") {
            return json({success:false,message:"Existing COD collection does not match this request"},409);
          }

          return json({
            success:true,
            message:"COD collection already recorded",
            collection:existingCollection,
            already_recorded:true
          });
        }
        // Single guarded INSERT ... SELECT: re-check assignment, delivery state,
        // COD status and exact outstanding amount in the same write statement.
        // The unique order_id index is the final defence against concurrent submissions.
        let row = null;
        try {
          row = await env.DB.prepare(`
            INSERT INTO delivery_collections
              (order_id,delivery_man_id,amount,payment_method,collection_status)
            SELECT o.id, ?, ?, 'cod', 'collected'
            FROM orders o
            WHERE o.id = ?
              AND o.delivery_man_id = ?
              AND o.order_status = 'delivered'
              AND LOWER(o.payment_method) = 'cod'
              AND LOWER(o.payment_status) != 'paid'
              AND ABS(o.total_amount - ?) <= 0.01
            RETURNING *
          `).bind(auth.sub,amount,orderId,auth.sub,amount).first();
        } catch (error) {
          if (String(error?.message || "").toUpperCase().includes("UNIQUE")) {
            const existing = await env.DB.prepare(
              "SELECT * FROM delivery_collections WHERE order_id=?"
            ).bind(orderId).first();
            if (existing && Number(existing.delivery_man_id) === Number(auth.sub) &&
                Math.abs(Number(existing.amount)-amount) <= 0.01 &&
                existing.collection_status !== "rejected") {
              return json({success:true,message:"COD collection already recorded",collection:existing,already_recorded:true});
            }
            return json({success:false,message:"à¦à¦‡ à¦…à¦°à§à¦¡à¦¾à¦°à§‡à¦° COD à¦¸à¦‚à¦—à§à¦°à¦¹ à¦‡à¦¤à¦¿à¦®à¦§à§à¦¯à§‡ à¦°à§‡à¦•à¦°à§à¦¡ à¦¹à§Ÿà§‡à¦›à§‡"},409);
          }
          throw error;
        }
        if (!row) {
          const order = await env.DB.prepare(
            "SELECT id,delivery_man_id,total_amount,payment_method,payment_status,order_status FROM orders WHERE id=?"
          ).bind(orderId).first();
          if (!order || Number(order.delivery_man_id) !== Number(auth.sub)) {
            return json({success:false,message:"Assigned order not found"},404);
          }
          if (order.order_status !== "delivered" || String(order.payment_method).toLowerCase() !== "cod" ||
              String(order.payment_status).toLowerCase() === "paid" ||
              Math.abs(Number(order.total_amount)-amount) > 0.01) {
            return json({success:false,message:"COD amount, delivery state or payment state is invalid"},409);
          }
          return json({success:false,message:"COD collection could not be recorded"},409);
        }
        await env.DB.prepare(`
          INSERT INTO delivery_audit_events
            (order_id,delivery_man_id,actor_user_id,actor_role,event_type,new_value,details_json)
          VALUES(?,?,?,'delivery_man','cod_collected','collected',?)
        `).bind(orderId,Number(auth.sub),Number(auth.sub),JSON.stringify({collection_id:row.id,amount})).run();
        return json({success:true,collection:row},201);
      }
      // DELIVERY PERSON: SUBMIT COLLECTED COD TO ADMIN
      const collectionSubmitMatch=url.pathname.match(/^\/api\/delivery\/collections\/(\d+)\/submit$/);
      if(collectionSubmitMatch&&request.method==="PATCH"){
        const auth=await readAuthToken();
        if(!auth||auth.role!=="delivery_man") return json({success:false,message:"Delivery account login required"},401);
        const profile=await env.DB.prepare("SELECT approval_status FROM delivery_profiles WHERE user_id=?").bind(auth.sub).first();
        if(!profile||profile.approval_status!=="approved") return json({success:false,message:"Delivery account is not approved"},403);
        const collectionId=Number(collectionSubmitMatch[1]);
        let row=await env.DB.prepare("UPDATE delivery_collections SET collection_status='submitted' WHERE id=? AND delivery_man_id=? AND collection_status='collected' RETURNING *").bind(collectionId,auth.sub).first();
        if(!row) {
          row=await env.DB.prepare("SELECT * FROM delivery_collections WHERE id=? AND delivery_man_id=? AND collection_status='submitted'").bind(collectionId,auth.sub).first();
          if(row) return json({success:true,message:"COD collection was already submitted",collection:row,already_submitted:true});
          return json({success:false,message:"Collected COD record not found or already processed"},404);
        }
        await env.DB.prepare(`
          INSERT INTO delivery_audit_events
            (order_id,delivery_man_id,actor_user_id,actor_role,event_type,previous_value,new_value,details_json)
          VALUES(?,?,?,'delivery_man','cod_submitted','collected','submitted',?)
        `).bind(row.order_id,Number(auth.sub),Number(auth.sub),JSON.stringify({collection_id:row.id,amount:row.amount})).run();
        return json({success:true,message:"COD collection submitted to Admin",collection:row});
      }

      // ADMIN: VERIFY DELIVERY COLLECTIONS
      if(url.pathname==="/api/admin/delivery-collections"&&request.method==="GET"){
        if(!(await isAdmin())) return json({success:false,message:"Admin access required"},403);
        const rows=await env.DB.prepare(`SELECT c.*,u.name AS delivery_name FROM delivery_collections c JOIN users u ON u.id=c.delivery_man_id ORDER BY c.id DESC LIMIT 100`).all();
        return json({success:true,collections:rows.results||[]});
      }
      const collectionMatch=url.pathname.match(/^\/api\/admin\/delivery-collections\/(\d+)\/status$/);
      if(collectionMatch&&request.method==="PATCH"){
        if(!(await isAdmin())) return json({success:false,message:"Admin access required"},403);
        const body=await readJson(request); const status=String(body.status||"");
        if(!["submitted","verified"].includes(status)) return json({success:false,message:"Status must be submitted or verified"},400);
        const collectionId = Number(collectionMatch[1]);
        if (status === "submitted") {
          const adminAuth=await readAuthToken();
          const collection = await env.DB.prepare(
            "UPDATE delivery_collections SET collection_status='submitted' WHERE id=? AND collection_status='collected' RETURNING *"
          ).bind(collectionId).first();
          if (!collection) return json({success:false,message:"Collection not found or invalid status transition"},404);
          await env.DB.prepare(`
            INSERT INTO delivery_audit_events
              (order_id,delivery_man_id,actor_user_id,actor_role,event_type,previous_value,new_value,details_json)
            VALUES(?,?,?,'admin','cod_submitted','collected','submitted',?)
          `).bind(collection.order_id,collection.delivery_man_id,Number(adminAuth.sub),JSON.stringify({collection_id:collectionId,amount:collection.amount,source:"admin_status_update"})).run();
          return json({success:true,collection});
        }

        // Verify collection and mark its COD payment paid in one atomic D1 batch.
        // The subqueries only match after the collection row has reached 'verified'.
        const pending = await env.DB.prepare(
          "SELECT id,order_id,delivery_man_id,amount FROM delivery_collections WHERE id=? AND collection_status='submitted'"
        ).bind(collectionId).first();
        if (!pending) return json({success:false,message:"Collection not found or invalid status transition"},404);
        const adminAuth=await readAuthToken();

        await env.DB.batch([
          env.DB.prepare(
            `UPDATE delivery_collections
             SET collection_status='verified'
             WHERE id=? AND collection_status='submitted'
               AND EXISTS (
                 SELECT 1 FROM orders o
                 WHERE o.id=delivery_collections.order_id
                   AND o.order_status='delivered'
                   AND LOWER(o.payment_method)='cod'
                   AND LOWER(o.payment_status)!='paid'
                   AND ABS(o.total_amount-delivery_collections.amount)<=0.01
                   AND EXISTS (
                     SELECT 1 FROM payments p
                     WHERE p.order_id=o.id
                       AND LOWER(p.payment_method)='cod'
                       AND LOWER(p.payment_status)!='paid'
                       AND ABS(p.amount-o.total_amount)<=0.01
                   )
               )`
          ).bind(collectionId),
          env.DB.prepare(
            `UPDATE orders
             SET payment_status='paid'
             WHERE LOWER(payment_method)='cod'
               AND order_status='delivered'
               AND LOWER(payment_status)!='paid'
               AND id=(SELECT order_id FROM delivery_collections WHERE id=? AND collection_status='verified')
               AND ABS(total_amount-(SELECT amount FROM delivery_collections WHERE id=? AND collection_status='verified'))<=0.01`
          ).bind(collectionId,collectionId),
          env.DB.prepare(
            `UPDATE payments
             SET payment_status='paid'
             WHERE order_id=(SELECT id FROM orders WHERE id=payments.order_id AND payment_status='paid' AND LOWER(payment_method)='cod')
               AND order_id=(SELECT order_id FROM delivery_collections WHERE id=? AND collection_status='verified')
               AND LOWER(payment_method)='cod'
               AND LOWER(payment_status)!='paid'
               AND ABS(amount-(SELECT amount FROM delivery_collections WHERE id=? AND collection_status='verified'))<=0.01`
          ).bind(collectionId,collectionId),
          env.DB.prepare(`
            INSERT INTO delivery_audit_events
              (order_id,delivery_man_id,actor_user_id,actor_role,event_type,previous_value,new_value,details_json)
            SELECT c.order_id,c.delivery_man_id,?,'admin','cod_verified','submitted','verified',?
            FROM delivery_collections c
            JOIN orders o ON o.id=c.order_id
            WHERE c.id=? AND c.collection_status='verified'
              AND LOWER(o.payment_status)='paid'
          `).bind(Number(adminAuth.sub),JSON.stringify({collection_id:collectionId,amount:pending.amount,source:"admin_cod_verification"}),collectionId)
        ]);

        const collection = await env.DB.prepare(`
          SELECT c.*,o.payment_status AS order_payment_status,
                 (SELECT COUNT(*) FROM payments p
                  WHERE p.order_id=c.order_id
                    AND LOWER(p.payment_method)='cod'
                    AND LOWER(p.payment_status)='paid'
                    AND ABS(p.amount-c.amount)<=0.01) AS paid_payment_rows
          FROM delivery_collections c
          JOIN orders o ON o.id=c.order_id
          WHERE c.id=?
        `).bind(collectionId).first();
        if (!collection || collection.collection_status !== "verified" ||
            String(collection.order_payment_status).toLowerCase() !== "paid" ||
            Number(collection.paid_payment_rows) < 1) {
          return json({success:false,message:"COD collection or linked payment verification failed"},409);
        }
        return json({success:true,collection});
      }

      // ADMIN: COMPANY PROFIT & LOSS AND MANUAL EXPENSES
      if(url.pathname==="/api/admin/company-profit" && request.method==="GET"){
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
      }
      if(url.pathname==="/api/admin/company-expenses" && request.method==="POST"){
        if(!(await isAdmin("company_profit.manage"))) return json({success:false,message:"Company expense management permission required"},403);
        const body=await readJson(request),amount=Number(body.amount),date=String(body.expense_date||"").trim(),category=String(body.category||"").trim(),description=String(body.description||"").trim(),reference=String(body.reference||"").trim();
        const allowed=["hosting","marketing","salary","office_rent","software","bank_charges","transport","utilities","tax","refund_adjustment","other"];
        if(!Number.isFinite(amount)||amount<=0||amount>100000000000||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(date)||!allowed.includes(category)||!description||description.length>500||reference.length>150)return json({success:false,message:"Valid amount, date, category and description are required"},400);
        const actor=await readAuthToken(),row=await env.DB.prepare("INSERT INTO company_expenses (expense_date,category,amount,description,reference,created_by,updated_by) VALUES(?,?,?,?,?,?,?) RETURNING *").bind(date,category,Math.round(amount*100)/100,description,reference||null,Number(actor.sub),Number(actor.sub)).first();
        await env.DB.prepare("INSERT INTO company_expense_audit(expense_id,actor_user_id,action,after_json) VALUES(?,? ,'created',?)").bind(row.id,Number(actor.sub),JSON.stringify(row)).run();
        return json({success:true,expense:row},201);
      }
      const companyExpenseMatch=url.pathname.match(/^\/api\/admin\/company-expenses\/([0-9]+)$/);
      if(companyExpenseMatch && request.method==="PATCH"){
        if(!(await isAdmin("company_profit.manage"))) return json({success:false,message:"Company expense management permission required"},403);
        const id=Number(companyExpenseMatch[1]),body=await readJson(request),before=await env.DB.prepare("SELECT * FROM company_expenses WHERE id=? AND deleted_at IS NULL").bind(id).first();
        if(!before)return json({success:false,message:"Expense not found"},404);
        const amount=Number(body.amount),date=String(body.expense_date||"").trim(),category=String(body.category||"").trim(),description=String(body.description||"").trim(),reference=String(body.reference||"").trim(),allowed=["hosting","marketing","salary","office_rent","software","bank_charges","transport","utilities","tax","refund_adjustment","other"];
        if(!Number.isFinite(amount)||amount<=0||amount>100000000000||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(date)||!allowed.includes(category)||!description||description.length>500||reference.length>150)return json({success:false,message:"Valid amount, date, category and description are required"},400);
        const actor=await readAuthToken(),row=await env.DB.prepare("UPDATE company_expenses SET expense_date=?,category=?,amount=?,description=?,reference=?,updated_by=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND deleted_at IS NULL RETURNING *").bind(date,category,Math.round(amount*100)/100,description,reference||null,Number(actor.sub),id).first();
        if(!row)return json({success:false,message:"Expense update failed"},409);
        await env.DB.prepare("INSERT INTO company_expense_audit(expense_id,actor_user_id,action,before_json,after_json) VALUES(?,? ,'updated',?,?)").bind(id,Number(actor.sub),JSON.stringify(before),JSON.stringify(row)).run();
        return json({success:true,expense:row});
      }
      if(companyExpenseMatch && request.method==="DELETE"){
        if(!(await isAdmin("company_profit.manage"))) return json({success:false,message:"Company expense management permission required"},403);
        const id=Number(companyExpenseMatch[1]),actor=await readAuthToken(),before=await env.DB.prepare("SELECT * FROM company_expenses WHERE id=? AND deleted_at IS NULL").bind(id).first();
        if(!before)return json({success:false,message:"Expense not found"},404);
        await env.DB.batch([env.DB.prepare("UPDATE company_expenses SET deleted_at=CURRENT_TIMESTAMP,deleted_by=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND deleted_at IS NULL").bind(Number(actor.sub),id),env.DB.prepare("INSERT INTO company_expense_audit(expense_id,actor_user_id,action,before_json) VALUES(?,? ,'deleted',?)").bind(id,Number(actor.sub),JSON.stringify(before))]);
        return json({success:true,message:"Expense removed from active profit calculation"});
      }
      // UNKNOWN ROUTE
      return json({
        success: false,
        message: "API route not found"
      }, 404);

    } catch (error) {
      const bodyFailure = bodyErrorResponse(error);
      if (bodyFailure) return bodyFailure;
      console.error("ONLINEBAZAR_API_ERROR_MESSAGE:", error?.message || String(error));
    console.error("ONLINEBAZAR_API_ERROR_STACK:", error?.stack || "");
      return json({ success:false, message:"Server error" },500);
    }
  }
};
