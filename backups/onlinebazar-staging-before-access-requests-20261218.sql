PRAGMA defer_foreign_keys=TRUE;
CREATE TABLE users (   id INTEGER PRIMARY KEY AUTOINCREMENT,   name TEXT NOT NULL,   email TEXT UNIQUE,   phone TEXT UNIQUE,   password_hash TEXT NOT NULL,   role TEXT NOT NULL DEFAULT 'buyer'     CHECK (role IN ('buyer','vendor','admin','delivery_man')),   email_verified INTEGER NOT NULL DEFAULT 0 CHECK (email_verified IN (0,1)),   phone_verified INTEGER NOT NULL DEFAULT 0 CHECK (phone_verified IN (0,1)),   created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, auth_version INTEGER NOT NULL DEFAULT 0, account_status TEXT NOT NULL DEFAULT 'active'
  CHECK (account_status IN ('active','disabled','deleted')), account_status_updated_at TEXT, account_status_updated_by INTEGER,   CHECK (email IS NOT NULL OR phone IS NOT NULL) );
INSERT INTO "users" ("id","name","email","phone","password_hash","role","email_verified","phone_verified","created_at","auth_version","account_status","account_status_updated_at","account_status_updated_by") VALUES(1,'OnlineBazar Staging Admin','ob-staging-admin@example.com',NULL,'pbkdf2$100000$gkX3n6KXgmRpWSZw2GG8Yg$H5Uneo9l0q-coAHlyOJl5f0VjBeT-w8W9IRQUYw3OKo','admin',0,0,'2026-12-04 20:56:08',0,'active',NULL,NULL);
INSERT INTO "users" ("id","name","email","phone","password_hash","role","email_verified","phone_verified","created_at","auth_version","account_status","account_status_updated_at","account_status_updated_by") VALUES(2,'OnlineBazar Test Vendor',NULL,'+8801775791700','pbkdf2$100000$DCIlExel8RTmhnIdkmBPEcfI$N8nRpEebUK3vsyGbbwImvOvs3xG3jUkh9RigzjTqWZM','vendor',0,1,'2026-12-04 21:41:55',0,'active',NULL,NULL);
INSERT INTO "users" ("id","name","email","phone","password_hash","role","email_verified","phone_verified","created_at","auth_version","account_status","account_status_updated_at","account_status_updated_by") VALUES(3,'OnlineBazar Checkout Tester','ob-staging-checkout-buyer@example.com',NULL,'pbkdf2$100000$8GZ9-16yAOroocexNKvkpA$sQ28fM1ewREP3D8xKIK5FKVRKgjB8dNSZkMysi7mE5s','buyer',0,0,'2026-12-04 21:59:42',0,'active',NULL,NULL);
INSERT INTO "users" ("id","name","email","phone","password_hash","role","email_verified","phone_verified","created_at","auth_version","account_status","account_status_updated_at","account_status_updated_by") VALUES(4,'OnlineBazar Test Delivery','ob-staging-delivery@example.com',NULL,'pbkdf2$100000$r7efzyG_sq0nOLfDNeppXQ$iLUSju9TDSmmnWkxOetzGE6QSAX76-m3Yep00GoIqHc','delivery_man',0,0,'2026-12-04 22:06:17',0,'active',NULL,NULL);
INSERT INTO "users" ("id","name","email","phone","password_hash","role","email_verified","phone_verified","created_at","auth_version","account_status","account_status_updated_at","account_status_updated_by") VALUES(5,'OnlineBazar Test Buyer',NULL,'+8801614457484','pbkdf2$100000$lHTOtIU6luxY08sb5AkPrdm0$QXZ5wFKccTsskHDhzzEYXsDHNuqQu4n6Rafx36cOlvI','buyer',0,1,'2026-12-05 09:36:40',0,'active',NULL,NULL);
INSERT INTO "users" ("id","name","email","phone","password_hash","role","email_verified","phone_verified","created_at","auth_version","account_status","account_status_updated_at","account_status_updated_by") VALUES(6,'OnlineBazar Test Vendor',NULL,'+8801714457484','pbkdf2$100000$jhtKawEa9i3bkRIdIcgMOKyl$Dj2_EPxSzMNqay8_xmkACCRI-vN8XBsnXQ8vBaDD0oA','vendor',0,1,'2026-12-05 10:23:53',0,'active',NULL,NULL);
INSERT INTO "users" ("id","name","email","phone","password_hash","role","email_verified","phone_verified","created_at","auth_version","account_status","account_status_updated_at","account_status_updated_by") VALUES(7,'OnlineBazar E2E Test Buyer','ob.staging.e2e.buyer.20261205@example.com',NULL,'pbkdf2$100000$b-QwusBPp1E8ZcyFyPae7d5J$M28rtiGzScAYvResAFoxYZgabssMnQBlpoMQHGTVzK4','buyer',0,0,'2026-12-05 14:39:55',0,'active',NULL,NULL);
INSERT INTO "users" ("id","name","email","phone","password_hash","role","email_verified","phone_verified","created_at","auth_version","account_status","account_status_updated_at","account_status_updated_by") VALUES(8,'OnlineBazar E2E Test Delivery','ob-staging-e2e.delivery.20261205@example.com',NULL,'pbkdf2$100000$GaqbMEV5ORzrtxwPBAjgGI6x$sN50TW3vqy3VQ26fZfUUxJtbvYm-24I1nVDzXp5LQUc','delivery_man',0,0,'2026-12-05 14:51:13',0,'active',NULL,NULL);
INSERT INTO "users" ("id","name","email","phone","password_hash","role","email_verified","phone_verified","created_at","auth_version","account_status","account_status_updated_at","account_status_updated_by") VALUES(9,'OnlineBazar OTP Atomic Test',NULL,'+8801000000099','pbkdf2$100000$T2ztJbR-d61yDnn6qdb7TQ$Aw1hWCBF7mrUFAaF4ZmZHOX4P_yXgzYau2LnFf_S4Ew','buyer',0,1,'2026-12-05 23:06:18',0,'active',NULL,NULL);
INSERT INTO "users" ("id","name","email","phone","password_hash","role","email_verified","phone_verified","created_at","auth_version","account_status","account_status_updated_at","account_status_updated_by") VALUES(10,'OnlineBazar Staging Buyer',NULL,'+999123456789','pbkdf2$100000$jfKVJa4wfs9GuWwZYh6T_Q$Pm2Ey9RIvUX44jM4QdLFusA1JKGKCAZfo8naZlh8qd0','buyer',0,1,'2026-12-06 10:28:26',0,'active',NULL,NULL);
INSERT INTO "users" ("id","name","email","phone","password_hash","role","email_verified","phone_verified","created_at","auth_version","account_status","account_status_updated_at","account_status_updated_by") VALUES(11,'OnlineBazar Staging Test Vendor',NULL,'+999123456788','pbkdf2$100000$Xh4eMJ2t1IzS_7N-_ZcXpg$RoTvEp3ERDh8cnVRnE8iASncxKOdlPb2OdoGepjJJrY','vendor',0,1,'2026-12-06 10:31:15',0,'active',NULL,NULL);
INSERT INTO "users" ("id","name","email","phone","password_hash","role","email_verified","phone_verified","created_at","auth_version","account_status","account_status_updated_at","account_status_updated_by") VALUES(12,'OnlineBazar Email Registration Test','ob-staging-registration.20261206153920@example.com',NULL,'pbkdf2$100000$rIaHeDnTBIV0nk29NqARKg$DaAzQY-Yz_v6euty0NfW9MZx11yNfXwuaV8GR1HsZB0','buyer',0,0,'2026-12-06 11:40:40',0,'active',NULL,NULL);
INSERT INTO "users" ("id","name","email","phone","password_hash","role","email_verified","phone_verified","created_at","auth_version","account_status","account_status_updated_at","account_status_updated_by") VALUES(13,'OnlineBazar Phone Registration Test',NULL,'+999123456701','pbkdf2$100000$xsdQ2AHwigqrFjs7knCQEg$klNs5G5gJjdZJ6dPbj_YB57gzgdaPazH3pcZvPoEwWM','buyer',0,1,'2026-12-06 11:40:41',0,'active',NULL,NULL);
INSERT INTO "users" ("id","name","email","phone","password_hash","role","email_verified","phone_verified","created_at","auth_version","account_status","account_status_updated_at","account_status_updated_by") VALUES(14,'OnlineBazar Isolation Test Vendor','ob-staging-isolation.20261206155628@example.com',NULL,'pbkdf2$100000$23OBe2SIMyijMzpJdvEkOA$jAtirSNHaa0BuZUZK8Mm4slEqwgnYsYekSDKokpOIos','vendor',0,0,'2026-12-06 11:56:27',0,'active',NULL,NULL);
INSERT INTO "users" ("id","name","email","phone","password_hash","role","email_verified","phone_verified","created_at","auth_version","account_status","account_status_updated_at","account_status_updated_by") VALUES(15,'Staging Concurrent Buyer','ob-concurrent-buyer.20261206160300@example.com',NULL,'pbkdf2$100000$VY_4TeWEhgXSb6DPsY-kZw$Lr_szlfJ3mk0h4y1o7y-fKctL_WOwUR76SNbJOq9xz4','buyer',0,0,'2026-12-06 12:02:59',0,'active',NULL,NULL);
INSERT INTO "users" ("id","name","email","phone","password_hash","role","email_verified","phone_verified","created_at","auth_version","account_status","account_status_updated_at","account_status_updated_by") VALUES(16,'Mahmudul Hasan Shafi','onlinebazarme@gmail.com','+971567886053','pbkdf2$100000$nexqRSPS6ulIeUq79GV21g$BYXPLOR8uom3wZCx6wp_8W_XSJPj-pXUv1Ny0gEyres','buyer',1,1,'2026-12-10 17:54:54',0,'active',NULL,NULL);
INSERT INTO "users" ("id","name","email","phone","password_hash","role","email_verified","phone_verified","created_at","auth_version","account_status","account_status_updated_at","account_status_updated_by") VALUES(17,'Saidul Islam','saidulislam123@gmail.com','+801714457484','pbkdf2$100000$vWBrtDSoHJ6GCoAw-yft5Q$yocAKm3IbUgZnDDNzKe17bCHKOh-dPvNNcvyaibkBCc','buyer',0,1,'2026-12-10 19:17:59',0,'active',NULL,NULL);
INSERT INTO "users" ("id","name","email","phone","password_hash","role","email_verified","phone_verified","created_at","auth_version","account_status","account_status_updated_at","account_status_updated_by") VALUES(18,'Abdul Khalek','abdulkhalekadmin1@gmail.com','+801614457484','pbkdf2$100000$m4a_qJt7vqidOJvUITmBmA$QGfYHYlywlVhhBxAtHknkRWdBVV0JWK7SdcA6NyGBPs','admin',0,0,'2026-12-10 20:19:45',0,'active',NULL,NULL);
INSERT INTO "users" ("id","name","email","phone","password_hash","role","email_verified","phone_verified","created_at","auth_version","account_status","account_status_updated_at","account_status_updated_by") VALUES(19,'Shahidullah Shuvo','shahidullahshuvoadmin2@gmail.com','+971543734892','pbkdf2$100000$iT7PvNIWQZrz4vEGqAO4-g$y0V4gt8fUSGsP48leAPes5dwK4dnXlfhYtyk_1VNyMY','admin',0,0,'2026-12-10 20:29:15',0,'active',NULL,NULL);
INSERT INTO "users" ("id","name","email","phone","password_hash","role","email_verified","phone_verified","created_at","auth_version","account_status","account_status_updated_at","account_status_updated_by") VALUES(20,'Abdul Majid','abutalhatest123@gmail.com','+8801918240206','pbkdf2$100000$ORt0wNQdK4n8Vv48-YVqiw$-ob8JEkWXzrfE9vberOkjmndeFVDCCu6Iz9aYq-yPRc','buyer',1,1,'2026-12-14 11:08:57',0,'active',NULL,NULL);
CREATE TABLE customers (   id INTEGER PRIMARY KEY AUTOINCREMENT,   name TEXT NOT NULL,   phone TEXT NOT NULL UNIQUE,   email TEXT,   address TEXT,   created_at TEXT DEFAULT CURRENT_TIMESTAMP );
CREATE TABLE vendor_profiles (   id INTEGER PRIMARY KEY AUTOINCREMENT,   user_id INTEGER NOT NULL UNIQUE,   shop_name TEXT NOT NULL,   shop_description TEXT,   address TEXT,   commission_rate REAL NOT NULL DEFAULT 5.0     CHECK (commission_rate >= 0 AND commission_rate <= 100),   approval_status TEXT NOT NULL DEFAULT 'pending'     CHECK (approval_status IN ('pending','approved','rejected')),   created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,   FOREIGN KEY (user_id) REFERENCES users(id) );
INSERT INTO "vendor_profiles" ("id","user_id","shop_name","shop_description","address","commission_rate","approval_status","created_at") VALUES(1,2,'OnlineBazar Test Shop 2','','',5,'approved','2026-12-04 21:41:55');
INSERT INTO "vendor_profiles" ("id","user_id","shop_name","shop_description","address","commission_rate","approval_status","created_at") VALUES(2,6,'OnlineBazar Test Shop','','',5,'approved','2026-12-05 10:23:53');
INSERT INTO "vendor_profiles" ("id","user_id","shop_name","shop_description","address","commission_rate","approval_status","created_at") VALUES(3,11,'OnlineBazar Staging Test Shop','Staging approval test only','',5,'approved','2026-12-06 10:31:15');
INSERT INTO "vendor_profiles" ("id","user_id","shop_name","shop_description","address","commission_rate","approval_status","created_at") VALUES(4,14,'OnlineBazar Isolation Test Shop','','Staging Test Address, Dhaka, Bangladesh',5,'approved','2026-12-06 11:56:27');
CREATE TABLE delivery_profiles (   id INTEGER PRIMARY KEY AUTOINCREMENT,   user_id INTEGER NOT NULL UNIQUE,   vehicle_type TEXT,   vehicle_number TEXT,   address TEXT,   approval_status TEXT NOT NULL DEFAULT 'pending'     CHECK (approval_status IN ('pending','approved','rejected')),   created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,   FOREIGN KEY (user_id) REFERENCES users(id) );
INSERT INTO "delivery_profiles" ("id","user_id","vehicle_type","vehicle_number","address","approval_status","created_at") VALUES(1,4,'Motorcycle','STAGING-TEST-01','OnlineBazar Staging Test Address','approved','2026-12-04 22:06:17');
INSERT INTO "delivery_profiles" ("id","user_id","vehicle_type","vehicle_number","address","approval_status","created_at") VALUES(2,8,'','','','approved','2026-12-05 14:51:13');
CREATE TABLE products (   id INTEGER PRIMARY KEY AUTOINCREMENT,   vendor_id INTEGER NOT NULL,   name TEXT NOT NULL,   description TEXT,   price REAL NOT NULL CHECK (price >= 0),   stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),   image_url TEXT,   category TEXT,   status TEXT NOT NULL DEFAULT 'pending'     CHECK (status IN ('pending','approved','rejected')),   created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,   FOREIGN KEY (vendor_id) REFERENCES users(id) );
INSERT INTO "products" ("id","vendor_id","name","description","price","stock","image_url","category","status","created_at") VALUES(1,2,'Miniket Rice 5 KG','Premium quality Miniket rice',450,28,'','Groceries','approved','2026-12-04 21:51:15');
INSERT INTO "products" ("id","vendor_id","name","description","price","stock","image_url","category","status","created_at") VALUES(2,2,'Soybean Oil 2 Litre','Refined soybean cooking oil',350,25,'','Groceries','approved','2026-12-04 21:51:15');
INSERT INTO "products" ("id","vendor_id","name","description","price","stock","image_url","category","status","created_at") VALUES(3,2,'Men''s Casual Shirt','Comfortable cotton casual shirt',650,20,'','Fashion','approved','2026-12-04 21:51:15');
INSERT INTO "products" ("id","vendor_id","name","description","price","stock","image_url","category","status","created_at") VALUES(4,2,'Men''s Sneakers','Everyday casual sneakers',1200,15,'','Shoes','approved','2026-12-04 21:51:16');
INSERT INTO "products" ("id","vendor_id","name","description","price","stock","image_url","category","status","created_at") VALUES(5,2,'Classic Wrist Watch','Stylish everyday wrist watch',950,12,'','Watches','approved','2026-12-04 21:51:16');
INSERT INTO "products" ("id","vendor_id","name","description","price","stock","image_url","category","status","created_at") VALUES(6,2,'Wireless Earbuds','Bluetooth wireless earbuds',850,14,'','Electronics','approved','2026-12-04 21:51:16');
INSERT INTO "products" ("id","vendor_id","name","description","price","stock","image_url","category","status","created_at") VALUES(7,2,'Zero Stock Visibility Test','Temporary staging stock visibility test',10,0,'','Test','approved','2026-12-04 22:24:52');
INSERT INTO "products" ("id","vendor_id","name","description","price","stock","image_url","category","status","created_at") VALUES(8,6,'Cross Vendor Isolation Test V6 1796478526851','Staging-only isolation test. Do not sell.',123,1,'','Isolation Test','rejected','2026-12-05 13:48:46');
INSERT INTO "products" ("id","vendor_id","name","description","price","stock","image_url","category","status","created_at") VALUES(9,11,'Staging Vendor Test Phone','OnlineBazar test smartphone - Staging re-approval verification',15000,2,'','Mobile','approved','2026-12-06 11:19:50');
INSERT INTO "products" ("id","vendor_id","name","description","price","stock","image_url","category","status","created_at") VALUES(10,11,'Staging Concurrent Stock Test','One-unit concurrency security test',100,0,'','Test','approved','2026-12-06 12:02:58');
INSERT INTO "products" ("id","vendor_id","name","description","price","stock","image_url","category","status","created_at") VALUES(11,2,'Samsung Galaxy S25 (Test Product)','',1000,1,'','Mobile Phone','pending','2026-12-09 20:59:55');
INSERT INTO "products" ("id","vendor_id","name","description","price","stock","image_url","category","status","created_at") VALUES(12,2,'AC_SL1500_Smart phone','',150000,2,'','Mobile Phone','approved','2026-12-09 21:09:34');
INSERT INTO "products" ("id","vendor_id","name","description","price","stock","image_url","category","status","created_at") VALUES(13,2,'Baby_shop -Item Test','',650,1,'','Baby_shop','pending','2026-12-09 21:33:31');
INSERT INTO "products" ("id","vendor_id","name","description","price","stock","image_url","category","status","created_at") VALUES(14,6,'onlinebazar-phase3-review','',1500,0,'','Unknown','pending','2026-12-09 21:44:42');
INSERT INTO "products" ("id","vendor_id","name","description","price","stock","image_url","category","status","created_at") VALUES(15,6,'Cross Vendor Isolation Test V123','',600,0,'','Unknown','pending','2026-12-09 21:56:47');
INSERT INTO "products" ("id","vendor_id","name","description","price","stock","image_url","category","status","created_at") VALUES(17,6,'OnlineBazar-Staging-Deploy-Test Product','',1450,2,'','Testing-porpuse','pending','2026-12-09 22:05:25');
INSERT INTO "products" ("id","vendor_id","name","description","price","stock","image_url","category","status","created_at") VALUES(18,2,'Browny T-Shirt-AB','',850,2,'https://ik.imagekit.io/ic6ska0zl/onlinebazar-staging/vendors/2/products/vendor-2-49c5c4bb-447f-43b2-86ad-7a7f470fd813_ou55RLNUe.webp','T-Shirt','approved','2026-12-09 22:40:13');
CREATE TABLE orders (   id INTEGER PRIMARY KEY AUTOINCREMENT,   buyer_id INTEGER NOT NULL,   total_amount REAL NOT NULL CHECK (total_amount >= 0),   delivery_address TEXT NOT NULL,   phone TEXT NOT NULL,   payment_method TEXT NOT NULL DEFAULT 'cod',   payment_status TEXT NOT NULL DEFAULT 'unpaid',   order_status TEXT NOT NULL DEFAULT 'pending',   created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,   delivery_man_id INTEGER, stock_restored_at TEXT, delivered_at TEXT, cancelled_at TEXT, delivery_acceptance_status TEXT NOT NULL DEFAULT 'pending'
  CHECK (delivery_acceptance_status IN ('pending','accepted')), delivery_accepted_at TEXT,   FOREIGN KEY (buyer_id) REFERENCES users(id),   FOREIGN KEY (delivery_man_id) REFERENCES users(id) );
INSERT INTO "orders" ("id","buyer_id","total_amount","delivery_address","phone","payment_method","payment_status","order_status","created_at","delivery_man_id","stock_restored_at","delivered_at","cancelled_at","delivery_acceptance_status","delivery_accepted_at") VALUES(1,3,850,'OnlineBazar Staging Test Address','+8801000000000','cod','paid','delivered','2026-12-04 21:59:43',4,NULL,NULL,NULL,'pending',NULL);
INSERT INTO "orders" ("id","buyer_id","total_amount","delivery_address","phone","payment_method","payment_status","order_status","created_at","delivery_man_id","stock_restored_at","delivered_at","cancelled_at","delivery_acceptance_status","delivery_accepted_at") VALUES(2,3,950,'Staging Test Address, Dhaka, Bangladesh','+8801700000000','cod','unpaid','cancelled','2026-12-04 22:19:38',NULL,'dd3ae026-e57b-465c-b94b-10bd9e053b19',NULL,NULL,'pending',NULL);
INSERT INTO "orders" ("id","buyer_id","total_amount","delivery_address","phone","payment_method","payment_status","order_status","created_at","delivery_man_id","stock_restored_at","delivered_at","cancelled_at","delivery_acceptance_status","delivery_accepted_at") VALUES(3,3,10,'Staging Zero Stock Test, Dhaka, Bangladesh','+8801700000000','cod','unpaid','cancelled','2026-12-04 22:25:58',NULL,'6b421513-9684-41a5-b686-5a28b50e8798',NULL,NULL,'pending',NULL);
INSERT INTO "orders" ("id","buyer_id","total_amount","delivery_address","phone","payment_method","payment_status","order_status","created_at","delivery_man_id","stock_restored_at","delivered_at","cancelled_at","delivery_acceptance_status","delivery_accepted_at") VALUES(4,5,10,'STAGING TEST ONLY - DO NOT DELIVER','+8801614457484','cod','unpaid','pending','2026-12-05 12:22:13',NULL,NULL,NULL,NULL,'pending',NULL);
INSERT INTO "orders" ("id","buyer_id","total_amount","delivery_address","phone","payment_method","payment_status","order_status","created_at","delivery_man_id","stock_restored_at","delivered_at","cancelled_at","delivery_acceptance_status","delivery_accepted_at") VALUES(5,7,850,'STAGING E2E TEST ONLY - DO NOT DELIVER','+8801614457484','cod','paid','delivered','2026-12-05 14:42:24',8,NULL,NULL,NULL,'pending',NULL);
INSERT INTO "orders" ("id","buyer_id","total_amount","delivery_address","phone","payment_method","payment_status","order_status","created_at","delivery_man_id","stock_restored_at","delivered_at","cancelled_at","delivery_acceptance_status","delivery_accepted_at") VALUES(6,3,450,'STAGING E2E TEST ONLY - DO NOT DELIVER','+8801000000000','cod','paid','delivered','2026-12-05 22:36:48',4,NULL,NULL,NULL,'pending',NULL);
INSERT INTO "orders" ("id","buyer_id","total_amount","delivery_address","phone","payment_method","payment_status","order_status","created_at","delivery_man_id","stock_restored_at","delivered_at","cancelled_at","delivery_acceptance_status","delivery_accepted_at") VALUES(7,7,123,'STAGING E2E TEST ONLY - DO NOT DELIVER','+8801000000000','cod','paid','delivered','2026-12-05 23:07:35',4,NULL,NULL,NULL,'pending',NULL);
INSERT INTO "orders" ("id","buyer_id","total_amount","delivery_address","phone","payment_method","payment_status","order_status","created_at","delivery_man_id","stock_restored_at","delivered_at","cancelled_at","delivery_acceptance_status","delivery_accepted_at") VALUES(8,7,15000,'OnlineBazar Staging Test Address, Dhaka, Bangladesh','+999123456789','cod','paid','delivered','2026-12-06 11:31:57',8,NULL,NULL,NULL,'pending',NULL);
INSERT INTO "orders" ("id","buyer_id","total_amount","delivery_address","phone","payment_method","payment_status","order_status","created_at","delivery_man_id","stock_restored_at","delivered_at","cancelled_at","delivery_acceptance_status","delivery_accepted_at") VALUES(9,7,15000,'OnlineBazar Stock Cancellation Test, Dhaka, Bangladesh','+999123456789','cod','unpaid','cancelled','2026-12-06 11:58:08',NULL,'5a82774e-021c-4c93-bce8-961067f0e667',NULL,NULL,'pending',NULL);
INSERT INTO "orders" ("id","buyer_id","total_amount","delivery_address","phone","payment_method","payment_status","order_status","created_at","delivery_man_id","stock_restored_at","delivered_at","cancelled_at","delivery_acceptance_status","delivery_accepted_at") VALUES(10,7,100,'Concurrent Test Buyer One, Dhaka, Bangladesh','+999123456789','cod','unpaid','pending','2026-12-06 12:03:01',NULL,NULL,NULL,NULL,'pending',NULL);
INSERT INTO "orders" ("id","buyer_id","total_amount","delivery_address","phone","payment_method","payment_status","order_status","created_at","delivery_man_id","stock_restored_at","delivered_at","cancelled_at","delivery_acceptance_status","delivery_accepted_at") VALUES(11,7,15000,'STAGING E2E TEST ONLY - DO NOT DELIVER','+999123456789','cod','paid','delivered','2026-12-06 13:05:00',8,NULL,NULL,NULL,'pending',NULL);
INSERT INTO "orders" ("id","buyer_id","total_amount","delivery_address","phone","payment_method","payment_status","order_status","created_at","delivery_man_id","stock_restored_at","delivered_at","cancelled_at","delivery_acceptance_status","delivery_accepted_at") VALUES(12,5,15000,'Netrokona','+8801614457484','cod','unpaid','pending','2026-12-06 16:12:31',NULL,NULL,NULL,NULL,'pending',NULL);
INSERT INTO "orders" ("id","buyer_id","total_amount","delivery_address","phone","payment_method","payment_status","order_status","created_at","delivery_man_id","stock_restored_at","delivered_at","cancelled_at","delivery_acceptance_status","delivery_accepted_at") VALUES(13,16,850,'Ajman UAE','+971567886053','cod','unpaid','pending','2026-12-10 17:54:54',NULL,NULL,NULL,NULL,'pending',NULL);
INSERT INTO "orders" ("id","buyer_id","total_amount","delivery_address","phone","payment_method","payment_status","order_status","created_at","delivery_man_id","stock_restored_at","delivered_at","cancelled_at","delivery_acceptance_status","delivery_accepted_at") VALUES(14,16,850,'Perirchor, Mohangonj, Netrokona','+971567886053','cod','unpaid','pending','2026-12-10 19:14:09',NULL,NULL,NULL,NULL,'pending',NULL);
INSERT INTO "orders" ("id","buyer_id","total_amount","delivery_address","phone","payment_method","payment_status","order_status","created_at","delivery_man_id","stock_restored_at","delivered_at","cancelled_at","delivery_acceptance_status","delivery_accepted_at") VALUES(15,17,450,'Perirchor, Mohangonj, Netrokona','+801714457484','cod','unpaid','pending','2026-12-10 19:17:59',NULL,NULL,NULL,NULL,'pending',NULL);
CREATE TABLE order_items (   id INTEGER PRIMARY KEY AUTOINCREMENT,   order_id INTEGER NOT NULL,   product_id INTEGER NOT NULL,   vendor_id INTEGER NOT NULL,   quantity INTEGER NOT NULL CHECK (quantity > 0),   unit_price REAL NOT NULL CHECK (unit_price >= 0),   created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,   FOREIGN KEY (order_id) REFERENCES orders(id),   FOREIGN KEY (product_id) REFERENCES products(id),   FOREIGN KEY (vendor_id) REFERENCES users(id) );
INSERT INTO "order_items" ("id","order_id","product_id","vendor_id","quantity","unit_price","created_at") VALUES(1,1,6,2,1,850,'2026-12-04 21:59:43');
INSERT INTO "order_items" ("id","order_id","product_id","vendor_id","quantity","unit_price","created_at") VALUES(2,2,5,2,1,950,'2026-12-04 22:19:38');
INSERT INTO "order_items" ("id","order_id","product_id","vendor_id","quantity","unit_price","created_at") VALUES(3,3,7,2,1,10,'2026-12-04 22:25:58');
INSERT INTO "order_items" ("id","order_id","product_id","vendor_id","quantity","unit_price","created_at") VALUES(4,4,7,2,1,10,'2026-12-05 12:22:13');
INSERT INTO "order_items" ("id","order_id","product_id","vendor_id","quantity","unit_price","created_at") VALUES(5,5,6,2,1,850,'2026-12-05 14:42:24');
INSERT INTO "order_items" ("id","order_id","product_id","vendor_id","quantity","unit_price","created_at") VALUES(6,6,1,2,1,450,'2026-12-05 22:36:48');
INSERT INTO "order_items" ("id","order_id","product_id","vendor_id","quantity","unit_price","created_at") VALUES(7,7,8,6,1,123,'2026-12-05 23:07:35');
INSERT INTO "order_items" ("id","order_id","product_id","vendor_id","quantity","unit_price","created_at") VALUES(8,8,9,11,1,15000,'2026-12-06 11:31:57');
INSERT INTO "order_items" ("id","order_id","product_id","vendor_id","quantity","unit_price","created_at") VALUES(9,9,9,11,1,15000,'2026-12-06 11:58:08');
INSERT INTO "order_items" ("id","order_id","product_id","vendor_id","quantity","unit_price","created_at") VALUES(10,10,10,11,1,100,'2026-12-06 12:03:01');
INSERT INTO "order_items" ("id","order_id","product_id","vendor_id","quantity","unit_price","created_at") VALUES(11,11,9,11,1,15000,'2026-12-06 13:05:00');
INSERT INTO "order_items" ("id","order_id","product_id","vendor_id","quantity","unit_price","created_at") VALUES(12,12,9,11,1,15000,'2026-12-06 16:12:31');
INSERT INTO "order_items" ("id","order_id","product_id","vendor_id","quantity","unit_price","created_at") VALUES(13,13,6,2,1,850,'2026-12-10 17:54:54');
INSERT INTO "order_items" ("id","order_id","product_id","vendor_id","quantity","unit_price","created_at") VALUES(14,14,6,2,1,850,'2026-12-10 19:14:10');
INSERT INTO "order_items" ("id","order_id","product_id","vendor_id","quantity","unit_price","created_at") VALUES(15,15,1,2,1,450,'2026-12-10 19:17:59');
CREATE TABLE payments (   id INTEGER PRIMARY KEY AUTOINCREMENT,   order_id INTEGER NOT NULL,   amount REAL NOT NULL CHECK (amount >= 0),   payment_method TEXT NOT NULL,   transaction_id TEXT,   payment_status TEXT NOT NULL DEFAULT 'pending',   created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,   FOREIGN KEY (order_id) REFERENCES orders(id) );
INSERT INTO "payments" ("id","order_id","amount","payment_method","transaction_id","payment_status","created_at") VALUES(1,1,850,'cod',NULL,'paid','2026-12-04 21:59:43');
INSERT INTO "payments" ("id","order_id","amount","payment_method","transaction_id","payment_status","created_at") VALUES(2,2,950,'cod',NULL,'unpaid','2026-12-04 22:19:38');
INSERT INTO "payments" ("id","order_id","amount","payment_method","transaction_id","payment_status","created_at") VALUES(3,3,10,'cod',NULL,'unpaid','2026-12-04 22:25:58');
INSERT INTO "payments" ("id","order_id","amount","payment_method","transaction_id","payment_status","created_at") VALUES(4,4,10,'cod',NULL,'unpaid','2026-12-05 12:22:13');
INSERT INTO "payments" ("id","order_id","amount","payment_method","transaction_id","payment_status","created_at") VALUES(5,5,850,'cod',NULL,'paid','2026-12-05 14:42:24');
INSERT INTO "payments" ("id","order_id","amount","payment_method","transaction_id","payment_status","created_at") VALUES(6,6,450,'cod',NULL,'paid','2026-12-05 22:36:48');
INSERT INTO "payments" ("id","order_id","amount","payment_method","transaction_id","payment_status","created_at") VALUES(7,7,123,'cod',NULL,'paid','2026-12-05 23:07:35');
INSERT INTO "payments" ("id","order_id","amount","payment_method","transaction_id","payment_status","created_at") VALUES(8,8,15000,'cod',NULL,'paid','2026-12-06 11:31:57');
INSERT INTO "payments" ("id","order_id","amount","payment_method","transaction_id","payment_status","created_at") VALUES(9,9,15000,'cod',NULL,'unpaid','2026-12-06 11:58:08');
INSERT INTO "payments" ("id","order_id","amount","payment_method","transaction_id","payment_status","created_at") VALUES(10,10,100,'cod',NULL,'unpaid','2026-12-06 12:03:01');
INSERT INTO "payments" ("id","order_id","amount","payment_method","transaction_id","payment_status","created_at") VALUES(11,11,15000,'cod',NULL,'paid','2026-12-06 13:05:00');
INSERT INTO "payments" ("id","order_id","amount","payment_method","transaction_id","payment_status","created_at") VALUES(12,12,15000,'cod',NULL,'unpaid','2026-12-06 16:12:31');
INSERT INTO "payments" ("id","order_id","amount","payment_method","transaction_id","payment_status","created_at") VALUES(13,13,850,'cod',NULL,'unpaid','2026-12-10 17:54:54');
INSERT INTO "payments" ("id","order_id","amount","payment_method","transaction_id","payment_status","created_at") VALUES(14,14,850,'cod',NULL,'unpaid','2026-12-10 19:14:10');
INSERT INTO "payments" ("id","order_id","amount","payment_method","transaction_id","payment_status","created_at") VALUES(15,15,450,'cod',NULL,'unpaid','2026-12-10 19:17:59');
CREATE TABLE delivery_collections (   id INTEGER PRIMARY KEY AUTOINCREMENT,   order_id INTEGER NOT NULL,   delivery_man_id INTEGER NOT NULL,   amount REAL NOT NULL CHECK (amount >= 0),   payment_method TEXT NOT NULL DEFAULT 'cod',   collection_status TEXT NOT NULL DEFAULT 'collected'     CHECK (collection_status IN ('collected','submitted','verified')),   collected_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,   FOREIGN KEY (order_id) REFERENCES orders(id),   FOREIGN KEY (delivery_man_id) REFERENCES users(id) );
INSERT INTO "delivery_collections" ("id","order_id","delivery_man_id","amount","payment_method","collection_status","collected_at") VALUES(1,1,4,850,'cod','verified','2026-12-04 22:06:21');
INSERT INTO "delivery_collections" ("id","order_id","delivery_man_id","amount","payment_method","collection_status","collected_at") VALUES(2,5,8,850,'cod','verified','2026-12-05 14:59:12');
INSERT INTO "delivery_collections" ("id","order_id","delivery_man_id","amount","payment_method","collection_status","collected_at") VALUES(3,6,4,450,'cod','verified','2026-12-05 22:49:49');
INSERT INTO "delivery_collections" ("id","order_id","delivery_man_id","amount","payment_method","collection_status","collected_at") VALUES(4,7,4,123,'cod','verified','2026-12-05 23:13:53');
INSERT INTO "delivery_collections" ("id","order_id","delivery_man_id","amount","payment_method","collection_status","collected_at") VALUES(5,8,8,15000,'cod','verified','2026-12-06 11:37:02');
INSERT INTO "delivery_collections" ("id","order_id","delivery_man_id","amount","payment_method","collection_status","collected_at") VALUES(6,11,8,15000,'cod','verified','2026-12-06 13:13:25');
CREATE TABLE auth_login_attempts (   key_hash TEXT PRIMARY KEY,   window_started_at TEXT NOT NULL,   attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),   blocked_until TEXT,   updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP );
CREATE TABLE otp_verifications (   phone TEXT PRIMARY KEY,   otp_hash TEXT NOT NULL,   expires_at TEXT NOT NULL,   verified_at TEXT,   attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),   created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP );
INSERT INTO "otp_verifications" ("phone","otp_hash","expires_at","verified_at","attempts","created_at") VALUES('+999123456703','UrnFpzLVXOsddl7H7dyIW-Svg5cWA9k582RXLY4bYWg','2026-12-06 12:04:35','2026-12-06 11:59:36',1,'2026-12-06 11:59:35');
INSERT INTO "otp_verifications" ("phone","otp_hash","expires_at","verified_at","attempts","created_at") VALUES('+9710567886053','pNYIBIb2oRFVEIzi5IuB0qttA-RV-rECb3YDzd4p0lw','2026-12-14 09:19:56',NULL,0,'2026-12-14 09:14:56');
CREATE TABLE otp_request_log (   id INTEGER PRIMARY KEY AUTOINCREMENT,   phone TEXT NOT NULL,   created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP );
INSERT INTO "otp_request_log" ("id","phone","created_at") VALUES(9,'+9710567886053','2026-12-14 09:14:56');
INSERT INTO "otp_request_log" ("id","phone","created_at") VALUES(10,'+8801918240602','2026-12-14 11:39:04');
INSERT INTO "otp_request_log" ("id","phone","created_at") VALUES(11,'+8801918240602','2026-12-14 11:42:10');
INSERT INTO "otp_request_log" ("id","phone","created_at") VALUES(12,'+8801918240206','2026-12-14 11:45:02');
CREATE TABLE otp_request_limits (   key_hash TEXT PRIMARY KEY,   window_started_at TEXT NOT NULL,   attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),   blocked_until TEXT,   updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP );
INSERT INTO "otp_request_limits" ("key_hash","window_started_at","attempts","blocked_until","updated_at") VALUES('PsfUyB_DhfrlBujhCALk-lFJp-Q-GM8pdDMnR9t2E0Y','2026-12-14 09:14:56',1,NULL,'2026-12-14 09:14:56');
INSERT INTO "otp_request_limits" ("key_hash","window_started_at","attempts","blocked_until","updated_at") VALUES('MrpudLY98ZLjLZRh2qnzQbxuDJbXADr9OpICRA_c3OA','2026-12-14 11:39:04',3,NULL,'2026-12-14 11:45:02');
INSERT INTO "otp_request_limits" ("key_hash","window_started_at","attempts","blocked_until","updated_at") VALUES('tB3VyoSBRS2zA7Z8Wcpr7-rM-GesLYHokxHP4DXp_EE','2026-12-14 11:39:04',2,NULL,'2026-12-14 11:42:10');
INSERT INTO "otp_request_limits" ("key_hash","window_started_at","attempts","blocked_until","updated_at") VALUES('gcfGl0FKCs_WnT7Vf6MESvUVnWSLmIOCEbrCO2qbMoU','2026-12-14 11:45:02',1,NULL,'2026-12-14 11:45:02');
CREATE TABLE checkout_idempotency (   buyer_id INTEGER NOT NULL,   idempotency_key TEXT NOT NULL,   order_id INTEGER NOT NULL UNIQUE,   created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,   PRIMARY KEY (buyer_id, idempotency_key),   FOREIGN KEY (buyer_id) REFERENCES users(id),   FOREIGN KEY (order_id) REFERENCES orders(id) );
INSERT INTO "checkout_idempotency" ("buyer_id","idempotency_key","order_id","created_at") VALUES(3,'ob-staging-earbuds-test-001',1,'2026-12-04 21:59:43');
INSERT INTO "checkout_idempotency" ("buyer_id","idempotency_key","order_id","created_at") VALUES(3,'ob-cancel-test-836decbc-262a-47d8-b743-1958fe257dcf',2,'2026-12-04 22:19:38');
INSERT INTO "checkout_idempotency" ("buyer_id","idempotency_key","order_id","created_at") VALUES(3,'ob-zero-stock-975b8ac3-4287-4293-99f9-30b649298cd9',3,'2026-12-04 22:25:58');
INSERT INTO "checkout_idempotency" ("buyer_id","idempotency_key","order_id","created_at") VALUES(5,'ob-staging-e2e-checkout-20261205-01',4,'2026-12-05 12:22:13');
INSERT INTO "checkout_idempotency" ("buyer_id","idempotency_key","order_id","created_at") VALUES(7,'ob-staging-delivery-e2e-20261205-01',5,'2026-12-05 14:42:24');
INSERT INTO "checkout_idempotency" ("buyer_id","idempotency_key","order_id","created_at") VALUES(3,'staging-candidate-checkout-20261206-a1',6,'2026-12-05 22:36:48');
INSERT INTO "checkout_idempotency" ("buyer_id","idempotency_key","order_id","created_at") VALUES(7,'staging-cod-hardening-1796512055683',7,'2026-12-05 23:07:35');
INSERT INTO "checkout_idempotency" ("buyer_id","idempotency_key","order_id","created_at") VALUES(7,'staging-checkout-2ae363a2c014448f8edb7f82fb81fb70',8,'2026-12-06 11:31:57');
INSERT INTO "checkout_idempotency" ("buyer_id","idempotency_key","order_id","created_at") VALUES(7,'stock-cancel-ae75cd7bc1424979b9ac34388a464601',9,'2026-12-06 11:58:08');
INSERT INTO "checkout_idempotency" ("buyer_id","idempotency_key","order_id","created_at") VALUES(7,'concurrent-one-20261206160300',10,'2026-12-06 12:03:01');
INSERT INTO "checkout_idempotency" ("buyer_id","idempotency_key","order_id","created_at") VALUES(7,'OB-STAGING-ASSIGN-2a68e08838be4c2188f749578b6add2b',11,'2026-12-06 13:05:00');
INSERT INTO "checkout_idempotency" ("buyer_id","idempotency_key","order_id","created_at") VALUES(5,'22f57eb7-9d28-40da-b3f2-bd9a755f8e43',12,'2026-12-06 16:12:31');
INSERT INTO "checkout_idempotency" ("buyer_id","idempotency_key","order_id","created_at") VALUES(16,'45eb22ae-f349-45a7-b977-cdc74475ea90',13,'2026-12-10 17:54:54');
INSERT INTO "checkout_idempotency" ("buyer_id","idempotency_key","order_id","created_at") VALUES(16,'60f49718-6140-4bd8-bb50-9591e025722f',14,'2026-12-10 19:14:10');
INSERT INTO "checkout_idempotency" ("buyer_id","idempotency_key","order_id","created_at") VALUES(17,'54704fb9-ea0f-4aa9-b476-32e1d63c9357',15,'2026-12-10 19:17:59');
CREATE TABLE payment_transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL,
  payment_id INTEGER NOT NULL,
  provider TEXT NOT NULL CHECK (provider IN ('bkash','nagad','rocket','bank')),
  merchant_reference TEXT NOT NULL UNIQUE,
  provider_transaction_id TEXT UNIQUE,
  idempotency_key TEXT NOT NULL,
  amount REAL NOT NULL CHECK (amount > 0),
  currency TEXT NOT NULL DEFAULT 'BDT' CHECK (currency = 'BDT'),
  transaction_status TEXT NOT NULL DEFAULT 'created'
    CHECK (transaction_status IN ('created','initiated','pending','authorized','paid','failed','cancelled','expired','refund_pending','partially_refunded','refunded')),
  checkout_url TEXT,
  provider_response_code TEXT,
  failure_code TEXT,
  failure_message TEXT,
  initiated_at TEXT,
  paid_at TEXT,
  expired_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES orders(id),
  FOREIGN KEY (payment_id) REFERENCES payments(id),
  UNIQUE (order_id, idempotency_key)
);
CREATE TABLE payment_webhook_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  provider TEXT NOT NULL CHECK (provider IN ('bkash','nagad','rocket','bank')),
  provider_event_id TEXT NOT NULL,
  merchant_reference TEXT,
  provider_transaction_id TEXT,
  event_type TEXT NOT NULL,
  signature_verified INTEGER NOT NULL DEFAULT 0 CHECK (signature_verified IN (0,1)),
  processing_status TEXT NOT NULL DEFAULT 'received'
    CHECK (processing_status IN ('received','verified','processed','duplicate','rejected','failed')),
  payload_sha256 TEXT NOT NULL,
  received_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  processed_at TEXT,
  failure_reason TEXT,
  UNIQUE(provider, provider_event_id)
);
CREATE TABLE payment_refunds (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  payment_transaction_id INTEGER NOT NULL,
  merchant_refund_reference TEXT NOT NULL UNIQUE,
  provider_refund_id TEXT UNIQUE,
  amount REAL NOT NULL CHECK (amount > 0),
  refund_status TEXT NOT NULL DEFAULT 'requested'
    CHECK (refund_status IN ('requested','pending','succeeded','failed','cancelled')),
  reason TEXT,
  idempotency_key TEXT NOT NULL,
  requested_by INTEGER,
  requested_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at TEXT,
  FOREIGN KEY (payment_transaction_id) REFERENCES payment_transactions(id),
  FOREIGN KEY (requested_by) REFERENCES users(id),
  UNIQUE(payment_transaction_id, idempotency_key)
);
CREATE TABLE payment_reconciliation_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  provider TEXT NOT NULL CHECK (provider IN ('bkash','nagad','rocket','bank','cod')),
  payment_transaction_id INTEGER,
  reference TEXT NOT NULL,
  reconciliation_status TEXT NOT NULL
    CHECK (reconciliation_status IN ('matched','mismatched','missing','duplicate','review_required')),
  expected_amount REAL,
  received_amount REAL,
  notes TEXT,
  reviewed_by INTEGER,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (payment_transaction_id) REFERENCES payment_transactions(id),
  FOREIGN KEY (reviewed_by) REFERENCES users(id)
);
CREATE TABLE delivery_commissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL UNIQUE,
  delivery_man_id INTEGER NOT NULL,
  order_amount REAL NOT NULL CHECK (order_amount >= 0),
  commission_rate REAL NOT NULL DEFAULT 5.0
    CHECK (commission_rate >= 0 AND commission_rate <= 100),
  commission_amount REAL NOT NULL CHECK (commission_amount >= 0),
  earned_at TEXT,
  record_source TEXT NOT NULL DEFAULT 'live'
    CHECK (record_source IN ('live','legacy')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES orders(id),
  FOREIGN KEY (delivery_man_id) REFERENCES users(id)
);
INSERT INTO "delivery_commissions" ("id","order_id","delivery_man_id","order_amount","commission_rate","commission_amount","earned_at","record_source","created_at") VALUES(1,1,4,850,5,42.5,NULL,'legacy','2026-12-07 11:17:17');
INSERT INTO "delivery_commissions" ("id","order_id","delivery_man_id","order_amount","commission_rate","commission_amount","earned_at","record_source","created_at") VALUES(2,5,8,850,5,42.5,NULL,'legacy','2026-12-07 11:17:17');
INSERT INTO "delivery_commissions" ("id","order_id","delivery_man_id","order_amount","commission_rate","commission_amount","earned_at","record_source","created_at") VALUES(3,6,4,450,5,22.5,NULL,'legacy','2026-12-07 11:17:17');
INSERT INTO "delivery_commissions" ("id","order_id","delivery_man_id","order_amount","commission_rate","commission_amount","earned_at","record_source","created_at") VALUES(4,7,4,123,5,6.15,NULL,'legacy','2026-12-07 11:17:17');
INSERT INTO "delivery_commissions" ("id","order_id","delivery_man_id","order_amount","commission_rate","commission_amount","earned_at","record_source","created_at") VALUES(5,8,8,15000,5,750,NULL,'legacy','2026-12-07 11:17:17');
INSERT INTO "delivery_commissions" ("id","order_id","delivery_man_id","order_amount","commission_rate","commission_amount","earned_at","record_source","created_at") VALUES(6,11,8,15000,5,750,NULL,'legacy','2026-12-07 11:17:17');
CREATE TABLE delivery_payouts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  delivery_man_id INTEGER NOT NULL,
  amount REAL NOT NULL CHECK (amount > 0),
  payment_method TEXT NOT NULL,
  transaction_reference TEXT,
  notes TEXT,
  paid_by_admin_id INTEGER NOT NULL,
  paid_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (delivery_man_id) REFERENCES users(id),
  FOREIGN KEY (paid_by_admin_id) REFERENCES users(id)
);
CREATE TABLE delivery_payout_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  payout_id INTEGER NOT NULL,
  commission_id INTEGER NOT NULL UNIQUE,
  amount REAL NOT NULL CHECK (amount > 0),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (payout_id) REFERENCES delivery_payouts(id),
  FOREIGN KEY (commission_id) REFERENCES delivery_commissions(id)
);
CREATE TABLE IF NOT EXISTS "d1_migrations"(
		id         INTEGER PRIMARY KEY AUTOINCREMENT,
		name       TEXT UNIQUE,
		applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);
CREATE TABLE delivery_audit_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER,
  delivery_man_id INTEGER,
  actor_user_id INTEGER,
  actor_role TEXT NOT NULL CHECK (actor_role IN ('admin','delivery_man','system')),
  event_type TEXT NOT NULL CHECK (
    event_type IN (
      'rider_assigned','rider_reassigned','delivery_status_changed',
      'order_cancelled','cod_collected','cod_submitted','cod_verified',
      'rider_payout_recorded'
    )
  ),
  previous_value TEXT,
  new_value TEXT,
  reason TEXT,
  details_json TEXT,
  occurred_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES orders(id),
  FOREIGN KEY (delivery_man_id) REFERENCES users(id),
  FOREIGN KEY (actor_user_id) REFERENCES users(id)
);
CREATE TABLE admin_accounts (
  user_id INTEGER PRIMARY KEY,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  access_level TEXT NOT NULL CHECK (access_level IN ('super_admin','admin')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended')),
  must_change_password INTEGER NOT NULL DEFAULT 0 CHECK (must_change_password IN (0,1)),
  created_by INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES users(id)
);
INSERT INTO "admin_accounts" ("user_id","username","access_level","status","must_change_password","created_by","created_at","updated_at") VALUES(1,'obadmin1','super_admin','active',0,1,'2026-12-09 11:20:36','2026-12-09 11:20:36');
INSERT INTO "admin_accounts" ("user_id","username","access_level","status","must_change_password","created_by","created_at","updated_at") VALUES(18,'abdul-admin1','admin','active',0,1,'2026-12-10 20:19:45','2026-12-10 20:19:45');
INSERT INTO "admin_accounts" ("user_id","username","access_level","status","must_change_password","created_by","created_at","updated_at") VALUES(19,'shuvo-admin2','admin','active',0,1,'2026-12-10 20:29:15','2026-12-10 20:29:15');
CREATE TABLE admin_audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_admin_id INTEGER NOT NULL,
  target_admin_id INTEGER,
  action TEXT NOT NULL,
  details_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (actor_admin_id) REFERENCES users(id),
  FOREIGN KEY (target_admin_id) REFERENCES users(id)
);
INSERT INTO "admin_audit_logs" ("id","actor_admin_id","target_admin_id","action","details_json","created_at") VALUES(1,1,1,'super_admin_bootstrapped','{"username":"obadmin1","environment":"staging"}','2026-12-09 11:20:36');
INSERT INTO "admin_audit_logs" ("id","actor_admin_id","target_admin_id","action","details_json","created_at") VALUES(2,1,18,'additional_admin_permissions_rejected','{"before_permissions":[],"status":"rejected","permissions":[],"review_note":"Staging rejection test","request_id":1}','2026-12-17 18:27:19');
INSERT INTO "admin_audit_logs" ("id","actor_admin_id","target_admin_id","action","details_json","created_at") VALUES(3,1,18,'additional_admin_permissions_approved','{"before_permissions":[],"status":"approved","permissions":["buyers.view"],"review_note":"Staging approval test","request_id":2}','2026-12-17 18:27:20');
CREATE TABLE admin_access (
  user_id INTEGER PRIMARY KEY,
  admin_type TEXT NOT NULL CHECK (admin_type IN ('super_admin','additional_admin')),
  parent_super_admin_id INTEGER,
  permissions_json TEXT NOT NULL DEFAULT '[]'
    CHECK (json_valid(permissions_json) AND json_type(permissions_json)='array'),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0,1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (parent_super_admin_id) REFERENCES users(id),
  CHECK (
    (admin_type='super_admin' AND parent_super_admin_id IS NULL) OR
    (admin_type='additional_admin' AND parent_super_admin_id IS NOT NULL)
  )
);
INSERT INTO "admin_access" ("user_id","admin_type","parent_super_admin_id","permissions_json","is_active","created_at","updated_at") VALUES(1,'super_admin',NULL,'[]',1,'2026-12-09 19:32:41','2026-12-09 19:32:41');
INSERT INTO "admin_access" ("user_id","admin_type","parent_super_admin_id","permissions_json","is_active","created_at","updated_at") VALUES(18,'additional_admin',1,'["buyers.view"]',1,'2026-12-10 20:19:45','2026-12-17 18:27:20');
INSERT INTO "admin_access" ("user_id","admin_type","parent_super_admin_id","permissions_json","is_active","created_at","updated_at") VALUES(19,'additional_admin',1,'[]',1,'2026-12-10 20:29:15','2026-12-17 10:43:08');
CREATE TABLE admin_audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  performed_by INTEGER NOT NULL,
  target_user_id INTEGER,
  action TEXT NOT NULL CHECK(action IN (
    'additional_admin_created','permissions_updated','admin_activated','admin_deactivated'
  )),
  before_json TEXT,
  after_json TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(performed_by) REFERENCES users(id),
  FOREIGN KEY(target_user_id) REFERENCES users(id)
);
INSERT INTO "admin_audit_log" ("id","performed_by","target_user_id","action","before_json","after_json","created_at") VALUES(1,1,18,'additional_admin_created',NULL,'{"username":"abdul-admin1","permissions":["products.view","products.approve","products.manage","orders.view","orders.update","vendors.view","vendors.manage","delivery.view","delivery.manage","delivery.assign","cod.view","cod.verify","payments.view","riders.earnings.view","riders.payout"],"is_active":true}','2026-12-10 20:19:45');
INSERT INTO "admin_audit_log" ("id","performed_by","target_user_id","action","before_json","after_json","created_at") VALUES(2,1,19,'additional_admin_created',NULL,'{"username":"shuvo-admin2","permissions":["vendors.view","delivery.manage","payments.view"],"is_active":true}','2026-12-10 20:29:15');
INSERT INTO "admin_audit_log" ("id","performed_by","target_user_id","action","before_json","after_json","created_at") VALUES(3,1,19,'permissions_updated','{"permissions":["vendors.view","delivery.manage","payments.view"],"is_active":true}','{"permissions":["riders.manage","delivery.daily_report","delivery.assign"],"is_active":true}','2026-12-10 22:03:40');
INSERT INTO "admin_audit_log" ("id","performed_by","target_user_id","action","before_json","after_json","created_at") VALUES(4,1,19,'permissions_updated','{"permissions":["riders.manage","delivery.daily_report","delivery.assign"],"is_active":true}','{"permissions":["riders.manage","delivery.daily_report","vendors.view","delivery.assign","riders.payout","payments.view","orders.all.view","products.view"],"is_active":true}','2026-12-10 23:04:26');
INSERT INTO "admin_audit_log" ("id","performed_by","target_user_id","action","before_json","after_json","created_at") VALUES(5,1,19,'permissions_updated','{"permissions":["riders.manage","delivery.daily_report","vendors.view","delivery.assign","riders.payout","payments.view","orders.all.view","products.view"],"is_active":true}','{"permissions":["buyers.view","riders.manage","riders.earnings.view","delivery.daily_report","vendors.view","delivery.assign","riders.payout","cod.verify","payments.view","orders.all.view","products.view","products.approve"],"is_active":true}','2026-12-13 20:06:50');
INSERT INTO "admin_audit_log" ("id","performed_by","target_user_id","action","before_json","after_json","created_at") VALUES(6,1,18,'permissions_updated','{"permissions":["products.view","products.approve","products.manage","orders.view","orders.update","vendors.view","vendors.manage","delivery.view","delivery.manage","delivery.assign","cod.view","cod.verify","payments.view","riders.earnings.view","riders.payout"],"is_active":true}','{"permissions":["cod.verify","payments.view","orders.update","products.view","products.approve","products.manage"],"is_active":true}','2026-12-17 10:41:44');
INSERT INTO "admin_audit_log" ("id","performed_by","target_user_id","action","before_json","after_json","created_at") VALUES(7,1,18,'permissions_updated','{"permissions":["cod.verify","payments.view","orders.update","products.view","products.approve","products.manage"],"is_active":true}','{"permissions":[],"is_active":true}','2026-12-17 10:42:41');
INSERT INTO "admin_audit_log" ("id","performed_by","target_user_id","action","before_json","after_json","created_at") VALUES(8,1,19,'permissions_updated','{"permissions":["buyers.view","riders.manage","riders.earnings.view","delivery.daily_report","vendors.view","delivery.assign","riders.payout","cod.verify","payments.view","orders.all.view","products.view","products.approve"],"is_active":true}','{"permissions":[],"is_active":true}','2026-12-17 10:43:08');
CREATE TABLE checkout_otp_verifications (
  phone TEXT PRIMARY KEY,
  otp_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE checkout_otp_request_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  phone TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO "checkout_otp_request_log" ("id","phone","created_at") VALUES(1,'+971567886053','2026-12-10 17:52:14');
INSERT INTO "checkout_otp_request_log" ("id","phone","created_at") VALUES(2,'+971567886053','2026-12-10 17:54:35');
INSERT INTO "checkout_otp_request_log" ("id","phone","created_at") VALUES(3,'+971567886053','2026-12-10 19:13:54');
INSERT INTO "checkout_otp_request_log" ("id","phone","created_at") VALUES(4,'+801714457484','2026-12-10 19:17:50');
CREATE TABLE signup_otp_verifications (
  channel TEXT NOT NULL CHECK (channel IN ('email')),
  destination TEXT NOT NULL,
  otp_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  verified_at TEXT,
  attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts BETWEEN 0 AND 5),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (channel, destination)
);
INSERT INTO "signup_otp_verifications" ("channel","destination","otp_hash","expires_at","verified_at","attempts","created_at") VALUES('email','onlinebazarme@gmail.com','eaLTMdO44YYT9dIyzejQ_Td8mGOTsU5XME1yIUZAGJs','2026-12-14 10:33:37','2026-12-14 10:28:51',0,'2026-12-14 10:28:37');
CREATE TABLE signup_otp_request_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  channel TEXT NOT NULL CHECK (channel IN ('email')),
  destination TEXT NOT NULL,
  ip_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO "signup_otp_request_log" ("id","channel","destination","ip_hash","created_at") VALUES(1,'email','onlinebazarme@gmail.com','88qQSneGBSOXrQnvf8IrWOXwFsqVRvZ-iq6NfiFDUrk','2026-12-14 10:28:37');
INSERT INTO "signup_otp_request_log" ("id","channel","destination","ip_hash","created_at") VALUES(2,'email','abutalhatest123@gmail.com','88qQSneGBSOXrQnvf8IrWOXwFsqVRvZ-iq6NfiFDUrk','2026-12-14 11:06:41');
CREATE TABLE auth_sessions (
  jti TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('buyer','vendor','admin','delivery_man')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at TEXT NOT NULL,
  revoked_at TEXT,
  FOREIGN KEY(user_id) REFERENCES users(id)
);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('5981d491-0623-42a5-855f-9d7ef60ed8d4',1,'admin','2026-12-13 20:00:35','2026-12-20 20:00:35','2026-12-13 20:22:41');
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('7483be4d-e610-4661-8160-e0a2ddc7d414',4,'delivery_man','2026-12-13 20:37:25','2026-12-20 20:37:25','2026-12-13 20:48:06');
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('6268d5b9-178c-4e91-9d19-66bf38673ab0',1,'admin','2026-12-13 20:39:43','2026-12-20 20:39:43',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('4d0ba6f0-4cee-4a59-85a0-9e7bd0f18ba2',19,'admin','2026-12-14 07:28:15','2026-12-21 07:28:15',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('8e4fe8da-3cf9-41d9-8060-2c7b9f8b3e83',18,'admin','2026-12-14 07:29:17','2026-12-21 07:29:17',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('20411768-6a3a-416c-9a3c-7a437d181ed8',1,'admin','2026-12-14 07:30:09','2026-12-21 07:30:09',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('075f39a1-614b-4b65-95ca-6ad10d18ac3e',1,'admin','2026-12-14 07:43:45','2026-12-21 07:43:45',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('c704c652-14bd-4162-a68e-58ef6c764925',18,'admin','2026-12-14 07:44:23','2026-12-21 07:44:23',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('0d34fd0e-da88-4514-b5d2-cc54eddd7d1a',4,'delivery_man','2026-12-14 07:46:10','2026-12-21 07:46:10','2026-12-14 07:56:19');
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('09bbce3c-a6b4-41aa-be95-acbea86f8b8c',4,'delivery_man','2026-12-14 08:16:48','2026-12-21 08:16:48','2026-12-14 08:17:02');
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('043b8b38-8118-4b0c-a541-cfa8ebc08940',1,'admin','2026-12-14 08:19:23','2026-12-21 08:19:23',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('44ef732f-dd00-409d-adba-7a460d5bf89a',3,'buyer','2026-12-14 09:01:47','2026-12-21 09:01:47','2026-12-14 09:22:05');
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('7f86a7c9-7eb7-434e-91cf-682ef55bea60',1,'admin','2026-12-14 09:45:36','2026-12-21 09:45:36',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('a6a03df9-3fb4-4285-a22a-e2f932569753',20,'buyer','2026-12-14 11:08:57','2026-12-21 11:08:57',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('a894df29-3e08-4ab7-9523-1d63f55d5aba',20,'buyer','2026-12-14 11:09:33','2026-12-21 11:09:33','2026-12-14 11:21:19');
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('a7ed1a9a-b5ef-4a36-bb97-770599c03f8d',20,'buyer','2026-12-14 11:35:19','2026-12-21 11:35:19','2026-12-14 12:10:14');
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('e8bfb8cd-a8a8-4e30-9f1d-be70cd262480',4,'delivery_man','2026-12-14 13:04:16','2026-12-21 13:04:16','2026-12-14 13:20:53');
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('a391a5ea-923a-45ee-b53c-3f921a9f0e1f',1,'admin','2026-12-14 13:08:22','2026-12-21 13:08:22',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('09286d41-d047-4cc2-a74e-0ed09bcbc695',4,'delivery_man','2026-12-14 13:23:19','2026-12-21 13:23:19','2026-12-14 13:37:06');
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('377353a1-4665-4145-b7b0-96b2a0834aaa',1,'admin','2026-12-14 14:46:04','2026-12-21 14:46:04',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('4e8add08-1254-43ab-8b7f-02351ece25b1',1,'admin','2026-12-14 15:02:18','2026-12-21 15:02:18',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('a751e96d-2f7e-4ef6-ac18-f4a0512d85cf',18,'admin','2026-12-14 15:11:12','2026-12-21 15:11:12',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('61982f1e-f745-49d3-a265-71f36409c9bb',18,'admin','2026-12-14 15:18:00','2026-12-21 15:18:00',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('cfaa1fe8-b4a8-40e6-ba05-907eaeaebabc',1,'admin','2026-12-14 15:26:16','2026-12-14 18:47:22','2026-12-14 18:37:22');
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('f5dfcad5-6936-43ad-9ccc-890eb4dda43d',1,'admin','2026-12-14 18:38:36','2026-12-14 18:49:52',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('859fa1cd-1f89-4f6e-bc86-fbcb3c2639ef',1,'admin','2026-12-14 19:27:48','2026-12-14 19:49:07','2026-12-14 19:39:07');
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('f11d4d6d-6d13-49b8-929b-715e815b095e',1,'admin','2026-12-14 19:47:39','2026-12-14 19:58:20',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('2812feca-6508-4637-b4b9-a9701a02f6bd',18,'admin','2026-12-14 19:51:49','2026-12-14 20:01:53',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('56fd3e3a-b9e0-4f9b-9d86-7e10e122623b',1,'admin','2026-12-14 21:21:08','2026-12-14 22:08:32',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('42718ee2-a1a0-40dd-899d-fde2f3236ee7',1,'admin','2026-12-14 22:20:57','2026-12-14 22:32:02',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('98e3a7af-b8b5-402e-a660-eeb3f76c5864',1,'admin','2026-12-14 22:39:21','2026-12-14 22:56:56',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('768e3d7b-f104-47ae-80d7-b99288311c9a',1,'admin','2026-12-14 22:59:33','2026-12-14 23:09:38',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('e7ad0eca-e9d8-451f-9200-0a9b71df31dc',1,'admin','2026-12-14 23:14:28','2026-12-14 23:24:45',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('fb47e4e3-4d2b-4e2f-bed6-e9057360c434',1,'admin','2026-12-14 23:37:31','2026-12-14 23:49:11','2026-12-14 23:39:11');
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('3bab1c27-5a7c-4ead-a9e4-9eba211a1b3b',18,'admin','2026-12-14 23:39:44','2026-12-14 23:49:46',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('ba306742-d19f-4040-96cb-8e2c6999796b',1,'admin','2026-12-15 08:07:20','2026-12-15 09:15:52',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('bddd15a6-aa0d-48bd-969d-3dd98ef75905',18,'admin','2026-12-15 08:49:47','2026-12-15 09:21:28',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('082163f2-be5d-41ca-ad7d-861f476dca8e',18,'admin','2026-12-15 09:22:50','2026-12-15 09:33:01',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('876804d4-50be-4b00-a4b7-fa9740e724ba',18,'admin','2026-12-15 09:33:46','2026-12-15 09:49:19',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('09af84b3-ee9c-4e20-aa01-bd2f5f10d0d1',1,'admin','2026-12-15 09:36:07','2026-12-15 09:46:11',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('0e42d6b7-5ab5-4b2d-bbee-a655c34664bd',1,'admin','2026-12-15 12:11:36','2026-12-15 12:38:46',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('7f09b86f-4095-4543-95dd-ff3bd38013f4',18,'admin','2026-12-15 12:14:34','2026-12-15 12:37:31','2026-12-15 12:27:31');
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('38fb1dc3-4918-4e89-a5be-9ca6050c4491',1,'admin','2026-12-15 13:21:25','2026-12-15 13:45:04',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('476a9832-9372-47f1-880f-c08a34bd5159',1,'admin','2026-12-15 13:48:52','2026-12-15 14:03:17',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('082b3afa-671d-47bb-adcb-8d69974517b1',1,'admin','2026-12-15 14:32:16','2026-12-15 14:58:35',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('1c14506d-1f79-45f4-b055-04450e72757c',1,'admin','2026-12-15 14:56:38','2026-12-15 15:21:21',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('6c6547ed-d1ad-4ad0-8881-9f3a72eddfca',1,'admin','2026-12-15 15:28:13','2026-12-15 15:47:37',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('c77ca28f-138e-430a-9498-0066e4641e0a',1,'admin','2026-12-15 16:35:16','2026-12-15 16:45:20',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('2085a09b-588c-43c6-9540-34a65b22c576',1,'admin','2026-12-15 16:49:08','2026-12-15 17:38:04','2026-12-15 17:28:04');
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('218f179d-1104-43dd-b40c-3a9948de12cd',1,'admin','2026-12-15 17:34:29','2026-12-15 17:57:59','2026-12-15 17:47:59');
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('ce9c7b26-55cb-4ec2-ac24-555a8d824916',1,'admin','2026-12-15 20:03:14','2026-12-15 20:26:52','2026-12-15 20:16:52');
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('0497c672-837b-4b13-9820-6055da0f001a',1,'admin','2026-12-15 20:28:11','2026-12-15 20:54:03','2026-12-15 20:44:03');
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('d917d2e1-3d9b-4405-8b20-a26dbefb2101',1,'admin','2026-12-15 20:46:57','2026-12-15 21:18:04','2026-12-15 21:08:04');
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('04eae92f-109b-417e-8824-8186912726de',18,'admin','2026-12-15 20:48:40','2026-12-15 21:18:04','2026-12-15 21:08:04');
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('76c9c887-d9df-4ea8-a740-de49216f8766',1,'admin','2026-12-16 10:09:01','2026-12-16 10:26:15',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('4a295dd6-e470-4a7e-bdc8-3b95ccc2327e',18,'admin','2026-12-16 10:10:41','2026-12-16 10:21:36',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('41eef7b3-d409-40b7-b5b6-58d393571c06',1,'admin','2026-12-16 10:56:10','2026-12-16 11:06:15',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('d1756ca1-5780-4a83-875f-b922c69ce94f',1,'admin','2026-12-16 13:46:15','2026-12-16 13:56:53',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('b498eaa3-a1b7-497b-b02f-b0815ac5bc88',1,'admin','2026-12-16 17:40:50','2026-12-16 17:50:59',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('e1cf00e2-bbcb-42c5-937c-256246b7eeb8',1,'admin','2026-12-16 18:02:34','2026-12-16 18:12:38',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('c7520f78-c90d-4cca-85d8-547c9b7cc47a',1,'admin','2026-12-16 18:32:55','2026-12-16 18:43:00',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('0faeec0e-0165-4177-a300-b53f0de67d70',1,'admin','2026-12-16 18:58:55','2026-12-16 19:09:01',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('324d4b8f-4e0b-4cd3-a565-5618e7549735',1,'admin','2026-12-16 19:33:44','2026-12-16 19:43:49',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('32039c89-4bbf-4839-9cad-10ed4ec69d71',1,'admin','2026-12-16 19:50:39','2026-12-16 20:02:13',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('22ea6893-1561-4491-aed5-2d1f482b43b8',1,'admin','2026-12-16 20:17:37','2026-12-16 20:27:49',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('4bce6c8d-2716-4fdc-9640-08a31d73cd17',1,'admin','2026-12-16 20:34:15','2026-12-16 20:44:20',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('5b1b563a-490b-4461-9475-ce9281d3efa7',1,'admin','2026-12-16 20:56:22','2026-12-16 21:26:50',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('b34087f1-5000-4360-94dd-589a9710f4b6',18,'admin','2026-12-16 21:23:11','2026-12-16 21:33:14',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('de05d621-d1ef-48e0-acbd-a01828457896',1,'admin','2026-12-16 21:50:21','2026-12-16 22:02:53',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('f35c3cef-55d4-4851-89c0-7e7fdef513fe',1,'admin','2026-12-17 09:37:04','2026-12-17 09:48:05',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('d1b7753b-bcc3-412c-8c76-e2b2ba2f2fb9',1,'admin','2026-12-17 10:00:27','2026-12-17 10:31:29',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('f18a2e5c-7850-4e13-8bd3-19ade073a589',1,'admin','2026-12-17 10:41:04','2026-12-17 11:07:28',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('8b1e75cc-b95f-4d26-8307-9a60533a6313',18,'admin','2026-12-17 10:44:41','2026-12-17 11:06:42',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('cb1911eb-c0e2-41e9-9d78-3db2c56e8ad1',19,'admin','2026-12-17 10:45:57','2026-12-17 11:01:07',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('1b437faa-a152-4e80-b871-7e50337c1c96',1,'admin','2026-12-17 12:09:43','2026-12-17 12:23:10',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('6d463b8f-78e9-401d-816c-75391a85d90b',18,'admin','2026-12-17 12:14:01','2026-12-17 12:24:04',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('41c2a0eb-31fb-4891-aa36-532f7885d209',19,'admin','2026-12-17 12:15:01','2026-12-17 12:25:06',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('22b4d842-f02e-4dc2-9413-21fe26e90b47',1,'admin','2026-12-17 16:52:07','2026-12-17 17:03:19',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('a02a57d2-58d8-44e7-b7bb-4927e5992291',18,'admin','2026-12-17 16:53:53','2026-12-17 17:03:55',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('32063cbc-4bfc-4efa-8097-dea84ee652c3',18,'admin','2026-12-17 17:42:56','2026-12-17 17:52:58',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('2355f77f-e76b-4136-8f37-352e0dd9151b',1,'admin','2026-12-17 18:27:16','2026-12-17 18:37:20',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('45b5d763-4fcd-43ab-9ff3-14e8a526a4c7',18,'admin','2026-12-17 18:27:17','2026-12-17 18:37:21',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('982efaa7-9ebd-42df-b06a-328a81193c87',1,'admin','2026-12-17 18:30:46','2026-12-17 18:41:15',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('91860fed-7763-49c5-8673-8570c8313563',18,'admin','2026-12-17 18:32:12','2026-12-17 18:42:14',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('a27049dc-a84a-43f3-9f34-be5064f70410',18,'admin','2026-12-17 18:33:17','2026-12-17 18:44:37',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('eae8739a-59cf-4a20-9f29-a68a30787960',1,'admin','2026-12-17 18:35:22','2026-12-17 18:46:15',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('8cb420ec-6624-4da6-a215-10e218243873',1,'admin','2026-12-17 18:51:11','2026-12-17 19:01:18',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('82605ca5-436b-4aa8-83c3-a9e78fbd0701',1,'admin','2026-12-17 18:55:46','2026-12-17 19:05:51',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('0e4a4672-c04b-4b87-b036-57aee4bc7718',1,'admin','2026-12-17 19:20:28','2026-12-17 19:30:34',NULL);
INSERT INTO "auth_sessions" ("jti","user_id","role","created_at","expires_at","revoked_at") VALUES('458fe831-355a-472f-bd97-c10ddb97101a',1,'admin','2026-12-17 20:03:07','2026-12-17 20:13:12',NULL);
CREATE TABLE password_reset_challenges (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  FOREIGN KEY(user_id) REFERENCES users(id)
);
INSERT INTO "password_reset_challenges" ("token_hash","user_id","created_at","expires_at","used_at") VALUES('9QpdD1M33xiL6j313IY8lrQhpp942hYbDqOyTcGiWNQ',3,'2026-12-14 09:00:31','2026-12-14 09:30:31','2026-12-14 09:01:23');
CREATE TABLE password_reset_request_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email_key TEXT NOT NULL,
  ip_key TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO "password_reset_request_log" ("id","email_key","ip_key","created_at") VALUES(1,'SciYJiUaVWQoZaejXLXHG8IS6W4H-5MGt20w251cKZA','WkLUjGp0hNSnrfwt-dh3a-W6MkYtjUftsKcql5xFx30','2026-12-13 20:35:19');
INSERT INTO "password_reset_request_log" ("id","email_key","ip_key","created_at") VALUES(2,'J3r-WhowOSOXijTfMitxIT9iiUtX8t5o0ILeFwwUWpw','RQDyCCUK5gWZjHechMfsKfxnEsRyAzCX4viLX059aa0','2026-12-14 08:57:14');
INSERT INTO "password_reset_request_log" ("id","email_key","ip_key","created_at") VALUES(3,'J3r-WhowOSOXijTfMitxIT9iiUtX8t5o0ILeFwwUWpw','RQDyCCUK5gWZjHechMfsKfxnEsRyAzCX4viLX059aa0','2026-12-14 09:00:31');
CREATE TABLE buyer_addresses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  buyer_id INTEGER NOT NULL,
  address_label TEXT NOT NULL DEFAULT 'বাড়ি',
  recipient_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  address_line TEXT NOT NULL,
  area TEXT NOT NULL,
  city TEXT NOT NULL,
  postal_code TEXT,
  delivery_instructions TEXT,
  is_default INTEGER NOT NULL DEFAULT 0 CHECK (is_default IN (0,1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (buyer_id) REFERENCES users(id) ON DELETE CASCADE,
  CHECK (length(trim(recipient_name)) BETWEEN 1 AND 100),
  CHECK (length(trim(phone)) BETWEEN 8 AND 16),
  CHECK (length(trim(address_line)) BETWEEN 1 AND 300),
  CHECK (length(trim(area)) BETWEEN 1 AND 120),
  CHECK (length(trim(city)) BETWEEN 1 AND 120)
);
INSERT INTO "buyer_addresses" ("id","buyer_id","address_label","recipient_name","phone","address_line","area","city","postal_code","delivery_instructions","is_default","created_at","updated_at") VALUES(1,20,'Perirchor','Hasan','+8801918240602','Morolpara Bazar Road','Mohangonj','Netrakona',NULL,NULL,1,'2026-12-14 11:38:02','2026-12-14 11:40:22');
INSERT INTO "buyer_addresses" ("id","buyer_id","address_label","recipient_name","phone","address_line","area","city","postal_code","delivery_instructions","is_default","created_at","updated_at") VALUES(2,20,'বাড়ি','Hamid','+8801918240602','Bazar Road','Mohangonj','Netrakona',NULL,NULL,0,'2026-12-14 11:41:26','2026-12-14 11:41:26');
CREATE TABLE vendor_audit_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  vendor_user_id INTEGER NOT NULL,
  actor_user_id INTEGER,
  actor_role TEXT NOT NULL CHECK (actor_role IN ('admin','vendor','system')),
  event_type TEXT NOT NULL,
  reference_type TEXT,
  reference_id INTEGER,
  previous_value TEXT,
  new_value TEXT,
  reason TEXT,
  details_json TEXT,
  occurred_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  -- Subject and actor IDs are retained as historical identifiers; no FK is used.
);
INSERT INTO "vendor_audit_events" ("id","vendor_user_id","actor_user_id","actor_role","event_type","reference_type","reference_id","previous_value","new_value","reason","details_json","occurred_at") VALUES(1,2,NULL,'system','product_status_changed','product',18,'pending','approved',NULL,'{"source":"database_trigger"}','2026-12-15 20:53:30');
INSERT INTO "vendor_audit_events" ("id","vendor_user_id","actor_user_id","actor_role","event_type","reference_type","reference_id","previous_value","new_value","reason","details_json","occurred_at") VALUES(2,2,NULL,'system','product_status_changed','product',12,'pending','approved',NULL,'{"source":"database_trigger"}','2026-12-15 20:55:03');
CREATE TABLE buyer_audit_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  buyer_user_id INTEGER NOT NULL,
  actor_user_id INTEGER,
  actor_role TEXT NOT NULL CHECK (actor_role IN ('admin','buyer','system')),
  event_type TEXT NOT NULL,
  reference_type TEXT,
  reference_id INTEGER,
  previous_value TEXT,
  new_value TEXT,
  reason TEXT,
  details_json TEXT,
  occurred_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  -- Subject and actor IDs are retained as historical identifiers; no FK is used.
);
CREATE TABLE admin_account_audit_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_user_id INTEGER,
  target_user_id INTEGER,
  target_role TEXT NOT NULL CHECK (target_role IN ('buyer','vendor','delivery_man')),
  action TEXT NOT NULL,
  before_json TEXT,
  after_json TEXT,
  reason TEXT,
  occurred_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE account_profile_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  profile_role TEXT NOT NULL CHECK (profile_role IN ('buyer','vendor','delivery_man')),
  event_type TEXT NOT NULL CHECK (event_type IN ('registered','profile_updated')),
  before_json TEXT,
  after_json TEXT NOT NULL,
  actor_user_id INTEGER,
  occurred_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (actor_user_id) REFERENCES users(id)
);
INSERT INTO "account_profile_history" ("id","user_id","profile_role","event_type","before_json","after_json","actor_user_id","occurred_at") VALUES(1,20,'buyer','registered',NULL,'{"name":"Abdul Majid","email":"abutalhatest123@gmail.com","phone":"+8801918240206","address":"Morolpara Bazar Road, Mohangonj, Netrakona","shop_name":"","shop_description":"","vehicle_type":"","vehicle_number":""}',NULL,'2026-12-14 11:08:57');
INSERT INTO "account_profile_history" ("id","user_id","profile_role","event_type","before_json","after_json","actor_user_id","occurred_at") VALUES(2,17,'buyer','registered',NULL,'{"name":"Saidul Islam","email":"saidulislam123@gmail.com","phone":"+801714457484","address":"","shop_name":"","shop_description":"","vehicle_type":"","vehicle_number":""}',NULL,'2026-12-10 19:17:59');
INSERT INTO "account_profile_history" ("id","user_id","profile_role","event_type","before_json","after_json","actor_user_id","occurred_at") VALUES(3,16,'buyer','registered',NULL,'{"name":"Mahmudul Hasan Shafi","email":"onlinebazarme@gmail.com","phone":"+971567886053","address":"","shop_name":"","shop_description":"","vehicle_type":"","vehicle_number":""}',NULL,'2026-12-10 17:54:54');
INSERT INTO "account_profile_history" ("id","user_id","profile_role","event_type","before_json","after_json","actor_user_id","occurred_at") VALUES(4,15,'buyer','registered',NULL,'{"name":"Staging Concurrent Buyer","email":"ob-concurrent-buyer.20261206160300@example.com","phone":null,"address":"","shop_name":"","shop_description":"","vehicle_type":"","vehicle_number":""}',NULL,'2026-12-06 12:02:59');
INSERT INTO "account_profile_history" ("id","user_id","profile_role","event_type","before_json","after_json","actor_user_id","occurred_at") VALUES(5,13,'buyer','registered',NULL,'{"name":"OnlineBazar Phone Registration Test","email":null,"phone":"+999123456701","address":"","shop_name":"","shop_description":"","vehicle_type":"","vehicle_number":""}',NULL,'2026-12-06 11:40:41');
INSERT INTO "account_profile_history" ("id","user_id","profile_role","event_type","before_json","after_json","actor_user_id","occurred_at") VALUES(6,12,'buyer','registered',NULL,'{"name":"OnlineBazar Email Registration Test","email":"ob-staging-registration.20261206153920@example.com","phone":null,"address":"","shop_name":"","shop_description":"","vehicle_type":"","vehicle_number":""}',NULL,'2026-12-06 11:40:40');
INSERT INTO "account_profile_history" ("id","user_id","profile_role","event_type","before_json","after_json","actor_user_id","occurred_at") VALUES(7,10,'buyer','registered',NULL,'{"name":"OnlineBazar Staging Buyer","email":null,"phone":"+999123456789","address":"","shop_name":"","shop_description":"","vehicle_type":"","vehicle_number":""}',NULL,'2026-12-06 10:28:26');
INSERT INTO "account_profile_history" ("id","user_id","profile_role","event_type","before_json","after_json","actor_user_id","occurred_at") VALUES(8,9,'buyer','registered',NULL,'{"name":"OnlineBazar OTP Atomic Test","email":null,"phone":"+8801000000099","address":"","shop_name":"","shop_description":"","vehicle_type":"","vehicle_number":""}',NULL,'2026-12-05 23:06:18');
INSERT INTO "account_profile_history" ("id","user_id","profile_role","event_type","before_json","after_json","actor_user_id","occurred_at") VALUES(9,7,'buyer','registered',NULL,'{"name":"OnlineBazar E2E Test Buyer","email":"ob.staging.e2e.buyer.20261205@example.com","phone":null,"address":"","shop_name":"","shop_description":"","vehicle_type":"","vehicle_number":""}',NULL,'2026-12-05 14:39:55');
INSERT INTO "account_profile_history" ("id","user_id","profile_role","event_type","before_json","after_json","actor_user_id","occurred_at") VALUES(10,5,'buyer','registered',NULL,'{"name":"OnlineBazar Test Buyer","email":null,"phone":"+8801614457484","address":"","shop_name":"","shop_description":"","vehicle_type":"","vehicle_number":""}',NULL,'2026-12-05 09:36:40');
INSERT INTO "account_profile_history" ("id","user_id","profile_role","event_type","before_json","after_json","actor_user_id","occurred_at") VALUES(11,3,'buyer','registered',NULL,'{"name":"OnlineBazar Checkout Tester","email":"ob-staging-checkout-buyer@example.com","phone":null,"address":"","shop_name":"","shop_description":"","vehicle_type":"","vehicle_number":""}',NULL,'2026-12-04 21:59:42');
INSERT INTO "account_profile_history" ("id","user_id","profile_role","event_type","before_json","after_json","actor_user_id","occurred_at") VALUES(12,8,'delivery_man','registered',NULL,'{"name":"OnlineBazar E2E Test Delivery","email":"ob-staging-e2e.delivery.20261205@example.com","phone":null,"address":"","shop_name":"","shop_description":"","vehicle_type":"","vehicle_number":""}',NULL,'2026-12-05 14:51:13');
INSERT INTO "account_profile_history" ("id","user_id","profile_role","event_type","before_json","after_json","actor_user_id","occurred_at") VALUES(13,4,'delivery_man','registered',NULL,'{"name":"OnlineBazar Test Delivery","email":"ob-staging-delivery@example.com","phone":null,"address":"OnlineBazar Staging Test Address","shop_name":"","shop_description":"","vehicle_type":"Motorcycle","vehicle_number":"STAGING-TEST-01"}',NULL,'2026-12-04 22:06:17');
INSERT INTO "account_profile_history" ("id","user_id","profile_role","event_type","before_json","after_json","actor_user_id","occurred_at") VALUES(14,14,'vendor','registered',NULL,'{"name":"OnlineBazar Isolation Test Vendor","email":"ob-staging-isolation.20261206155628@example.com","phone":null,"address":"Staging Test Address, Dhaka, Bangladesh","shop_name":"OnlineBazar Isolation Test Shop","shop_description":"","vehicle_type":"","vehicle_number":""}',NULL,'2026-12-06 11:56:27');
INSERT INTO "account_profile_history" ("id","user_id","profile_role","event_type","before_json","after_json","actor_user_id","occurred_at") VALUES(15,11,'vendor','registered',NULL,'{"name":"OnlineBazar Staging Test Vendor","email":null,"phone":"+999123456788","address":"","shop_name":"OnlineBazar Staging Test Shop","shop_description":"Staging approval test only","vehicle_type":"","vehicle_number":""}',NULL,'2026-12-06 10:31:15');
INSERT INTO "account_profile_history" ("id","user_id","profile_role","event_type","before_json","after_json","actor_user_id","occurred_at") VALUES(16,6,'vendor','registered',NULL,'{"name":"OnlineBazar Test Vendor","email":null,"phone":"+8801714457484","address":"","shop_name":"OnlineBazar Test Shop","shop_description":"","vehicle_type":"","vehicle_number":""}',NULL,'2026-12-05 10:23:53');
INSERT INTO "account_profile_history" ("id","user_id","profile_role","event_type","before_json","after_json","actor_user_id","occurred_at") VALUES(17,2,'vendor','registered',NULL,'{"name":"OnlineBazar Test Vendor","email":null,"phone":"+8801775791700","address":"","shop_name":"OnlineBazar Test Shop 2","shop_description":"","vehicle_type":"","vehicle_number":""}',NULL,'2026-12-04 21:41:55');
CREATE TABLE IF NOT EXISTS "staff_accounts" (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  username TEXT NOT NULL COLLATE NOCASE UNIQUE,
  email TEXT NOT NULL COLLATE NOCASE UNIQUE,
  mobile_number TEXT NOT NULL DEFAULT '',
  password_hash TEXT NOT NULL,
  job_role TEXT NOT NULL CHECK(job_role IN (
    'manager','assistant_manager','marketing_manager','assistant_marketing_manager',
    'hr_manager','operations_manager','accounts_manager','hr_assistant',
    'marketing_assistant','general_assistant','customer_support_assistant',
    'accounts_assistant','inventory_assistant','staff','staff_supervisor',
    'transport_manager','sales_manager','sales_supervisor'
  )),
  account_status TEXT NOT NULL DEFAULT 'active' CHECK(account_status IN ('active','disabled')),
  created_by INTEGER,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(created_by) REFERENCES users(id)
);
INSERT INTO "staff_accounts" ("id","full_name","username","email","mobile_number","password_hash","job_role","account_status","created_by","created_at","updated_at") VALUES(1,'Abdur Rahman','abdur-rahman-hr','abdurrahmanhrman1@gmail.com','','pbkdf2$100000$GNust30Tgx30Qv0jYfNVLQ$t-puzmjvLP6HFQyF2JZs0YYqa41Be_XpeVDPeUvhUTE','hr_manager','active',1,'2026-12-14 21:52:04','2026-12-14 21:58:32');
INSERT INTO "staff_accounts" ("id","full_name","username","email","mobile_number","password_hash","job_role","account_status","created_by","created_at","updated_at") VALUES(2,'Arif Hossain','demo_manager','manager.demo@onlinebazar.test','TEST-ONLY-NON-DIALABLE-001','pbkdf2$100000$3AM_zYXS-ugHx-QC_ewaTw$BZ9veakMrqs-aZv9tgIQBh34irmisGxJgjlRZobb5LE','manager','active',1,'2026-12-15 13:35:03','2026-12-15 13:35:03');
INSERT INTO "staff_accounts" ("id","full_name","username","email","mobile_number","password_hash","job_role","account_status","created_by","created_at","updated_at") VALUES(3,'Nusrat Jahan','demo_assistant_manager','assistant.manager.demo@onlinebazar.test','TEST-ONLY-NON-DIALABLE-002','pbkdf2$100000$1e29gXJ3EAHctZbeO__Hxg$zUP8x7zCHx0enUSYtwb6zdFlF-lGad9UaTPMZ_gSErw','assistant_manager','active',1,'2026-12-15 13:35:03','2026-12-15 13:35:03');
INSERT INTO "staff_accounts" ("id","full_name","username","email","mobile_number","password_hash","job_role","account_status","created_by","created_at","updated_at") VALUES(4,'Tanvir Ahmed','demo_marketing_manager','marketing.manager.demo@onlinebazar.test','TEST-ONLY-NON-DIALABLE-003','pbkdf2$100000$oXaeESqPqtUUzA8KTtOtqw$6gFu2YmsBXLZJcHC_h4X-GDHpQ7G4nWax16QJWjSRug','marketing_manager','active',1,'2026-12-15 13:35:03','2026-12-15 13:35:03');
INSERT INTO "staff_accounts" ("id","full_name","username","email","mobile_number","password_hash","job_role","account_status","created_by","created_at","updated_at") VALUES(5,'Maliha Islam','demo_assistant_marketing_manager','assistant.marketing.manager.demo@onlinebazar.test','TEST-ONLY-NON-DIALABLE-004','pbkdf2$100000$8Yr9siN3ytvzvKi555lzrw$mzTNZDyuEDb7wgjl7_caUFdIuvfvrJLnfVeI46le9PY','assistant_marketing_manager','active',1,'2026-12-15 13:35:03','2026-12-15 13:35:03');
INSERT INTO "staff_accounts" ("id","full_name","username","email","mobile_number","password_hash","job_role","account_status","created_by","created_at","updated_at") VALUES(6,'Ayesha Rahman','demo_hr_manager','hr.manager.demo@onlinebazar.test','TEST-ONLY-NON-DIALABLE-005','pbkdf2$100000$RcbCONOnROad2gMpCx0ldg$sqmjEsMQIQGBp2I6Z2RREuLB2BYNBWGAVUe6mD8CTi4','hr_manager','active',1,'2026-12-15 13:35:03','2026-12-15 13:35:03');
INSERT INTO "staff_accounts" ("id","full_name","username","email","mobile_number","password_hash","job_role","account_status","created_by","created_at","updated_at") VALUES(7,'Sabbir Khan','demo_operations_manager','operations.manager.demo@onlinebazar.test','TEST-ONLY-NON-DIALABLE-006','pbkdf2$100000$pLGs5NE9dPEa585SOG1Y1Q$Lj0WKNWDM4Lp1ybomxo7HQdGyUDWvNGPZRQYw0LctLM','operations_manager','active',1,'2026-12-15 13:35:03','2026-12-15 13:35:03');
INSERT INTO "staff_accounts" ("id","full_name","username","email","mobile_number","password_hash","job_role","account_status","created_by","created_at","updated_at") VALUES(8,'Farhana Akter','demo_accounts_manager','accounts.manager.demo@onlinebazar.test','TEST-ONLY-NON-DIALABLE-007','pbkdf2$100000$CodsJ1jICjXCbXCkVexyBg$SJn721BJi-K1-TmR68vK4_mQV6QAi2Jp2hx19oUB9bk','accounts_manager','active',1,'2026-12-15 13:35:03','2026-12-15 13:35:03');
INSERT INTO "staff_accounts" ("id","full_name","username","email","mobile_number","password_hash","job_role","account_status","created_by","created_at","updated_at") VALUES(9,'Mehedi Hasan','demo_hr_assistant','hr.assistant.demo@onlinebazar.test','TEST-ONLY-NON-DIALABLE-008','pbkdf2$100000$mYvVMezzV1BnxhqsoAbyFQ$bJ3h-pdKTQX3Xklq41TOcwMTV-k3OdyP8wyq2krWeSU','hr_assistant','active',1,'2026-12-15 13:35:03','2026-12-15 13:35:03');
INSERT INTO "staff_accounts" ("id","full_name","username","email","mobile_number","password_hash","job_role","account_status","created_by","created_at","updated_at") VALUES(10,'Jannatul Ferdous','demo_marketing_assistant','marketing.assistant.demo@onlinebazar.test','TEST-ONLY-NON-DIALABLE-009','pbkdf2$100000$sN5Y7I0FkDq8Y_Clu_ZKyA$e1nLGzIzvrBcShhdeFsBoyryHyqmPJ9F2VJSqjowcPc','marketing_assistant','active',1,'2026-12-15 13:35:03','2026-12-15 13:35:03');
INSERT INTO "staff_accounts" ("id","full_name","username","email","mobile_number","password_hash","job_role","account_status","created_by","created_at","updated_at") VALUES(11,'Rakibul Islam','demo_general_assistant','general.assistant.demo@onlinebazar.test','TEST-ONLY-NON-DIALABLE-010','pbkdf2$100000$XcqKM0pqi8f70qjX8KpUOQ$6AN7focB-iTO5lWIddvlIzKA7DRChqXRAK0QyFKJDR0','general_assistant','active',1,'2026-12-15 13:35:03','2026-12-15 13:35:03');
INSERT INTO "staff_accounts" ("id","full_name","username","email","mobile_number","password_hash","job_role","account_status","created_by","created_at","updated_at") VALUES(12,'Sumaiya Noor','demo_customer_support_assistant','customer.support.demo@onlinebazar.test','TEST-ONLY-NON-DIALABLE-011','pbkdf2$100000$u_z-gyMqfWUQMjDmCYeI4Q$720rSLIPEeK38qT7rrFZHHNU-Mc7rtuZlVC1Htfi6_E','customer_support_assistant','active',1,'2026-12-15 13:35:03','2026-12-15 13:35:03');
INSERT INTO "staff_accounts" ("id","full_name","username","email","mobile_number","password_hash","job_role","account_status","created_by","created_at","updated_at") VALUES(13,'Imran Hossain','demo_accounts_assistant','accounts.assistant.demo@onlinebazar.test','TEST-ONLY-NON-DIALABLE-012','pbkdf2$100000$9kJmbMNR2GCfZ8po4_jppQ$bywNrHJtenT2cKgiQHZ8T_trjPeQJWrrgk9zv-4DqSE','accounts_assistant','active',1,'2026-12-15 13:35:03','2026-12-15 13:35:03');
INSERT INTO "staff_accounts" ("id","full_name","username","email","mobile_number","password_hash","job_role","account_status","created_by","created_at","updated_at") VALUES(14,'Sadia Sultana','demo_inventory_assistant','inventory.assistant.demo@onlinebazar.test','TEST-ONLY-NON-DIALABLE-013','pbkdf2$100000$OuO-SvFKOSMRMLfCcfixNw$2hS7yFREnBdjtg2jBhEO5Yf14CSI_bKxUI_zwZDstMQ','inventory_assistant','active',1,'2026-12-15 13:35:03','2026-12-15 13:35:03');
INSERT INTO "staff_accounts" ("id","full_name","username","email","mobile_number","password_hash","job_role","account_status","created_by","created_at","updated_at") VALUES(15,'Rafi Ahmed','demo_staff','staff.demo@onlinebazar.test','TEST-ONLY-NON-DIALABLE-014','pbkdf2$100000$QP_ZF4mVgoQ5bSfGm60tUw$WQ5Os6JB2wC9SiS-4Gw7QVxm4GOY-d4azrVaaHCFlkM','staff','active',1,'2026-12-15 13:35:03','2026-12-15 13:35:03');
INSERT INTO "staff_accounts" ("id","full_name","username","email","mobile_number","password_hash","job_role","account_status","created_by","created_at","updated_at") VALUES(16,'Tania Akter','demo_staff_supervisor','staff.supervisor.demo@onlinebazar.test','TEST-ONLY-NON-DIALABLE-015','pbkdf2$100000$UC8cveDSvhIOos8WlRFDQg$aujdgFjBp-h7Rfpxe3ldKbBrx0S17ICBLpxeSndBT-4','staff_supervisor','active',1,'2026-12-15 13:35:03','2026-12-15 13:35:03');
INSERT INTO "staff_accounts" ("id","full_name","username","email","mobile_number","password_hash","job_role","account_status","created_by","created_at","updated_at") VALUES(17,'Hasan Mahmud','demo_transport_manager','transport.manager.demo@onlinebazar.test','TEST-ONLY-NON-DIALABLE-016','pbkdf2$100000$EsC-c5D4qjvpgG7AKp-n1w$Vf24H4tCOjksN4FkckA3F5IMlfKBjConeP-efQfaNhM','transport_manager','active',1,'2026-12-15 13:35:03','2026-12-15 13:35:03');
INSERT INTO "staff_accounts" ("id","full_name","username","email","mobile_number","password_hash","job_role","account_status","created_by","created_at","updated_at") VALUES(18,'Nabila Karim','demo_sales_manager','sales.manager.demo@onlinebazar.test','TEST-ONLY-NON-DIALABLE-017','pbkdf2$100000$QbSDnH44mns7rIN6xQvZ0g$p4o3zhMh2CHFZM4ScPYuPqfpHIjq3NROCp1gin8ul7Q','sales_manager','active',1,'2026-12-15 13:35:03','2026-12-15 13:35:03');
INSERT INTO "staff_accounts" ("id","full_name","username","email","mobile_number","password_hash","job_role","account_status","created_by","created_at","updated_at") VALUES(19,'Fahim Rahman','demo_sales_supervisor','sales.supervisor.demo@onlinebazar.test','TEST-ONLY-NON-DIALABLE-018','pbkdf2$100000$MAPhF_eIjksTGYrIy8y7CA$6FYjW6d3404wjWDaWBZQBucoUw0DodmGgeIayTDuppM','sales_supervisor','active',1,'2026-12-15 13:35:03','2026-12-15 13:35:03');
CREATE TABLE staff_auth_sessions (
 jti TEXT PRIMARY KEY, staff_id INTEGER NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 expires_at TEXT NOT NULL, revoked_at TEXT, FOREIGN KEY(staff_id) REFERENCES staff_accounts(id)
);
INSERT INTO "staff_auth_sessions" ("jti","staff_id","created_at","expires_at","revoked_at") VALUES('c8a8afef-ad28-4a7f-b1a0-85621dfd4758',2,'2026-12-15 13:55:24','2026-12-15 14:05:26',NULL);
INSERT INTO "staff_auth_sessions" ("jti","staff_id","created_at","expires_at","revoked_at") VALUES('60bc51ca-2156-4ef2-8ec9-c27becc20500',3,'2026-12-15 13:57:00','2026-12-15 14:07:02',NULL);
CREATE TABLE staff_account_audit_events (
 id INTEGER PRIMARY KEY AUTOINCREMENT, actor_admin_id INTEGER NOT NULL, staff_id INTEGER NOT NULL,
 action TEXT NOT NULL, before_json TEXT, after_json TEXT, occurred_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(actor_admin_id) REFERENCES users(id), FOREIGN KEY(staff_id) REFERENCES staff_accounts(id)
);
INSERT INTO "staff_account_audit_events" ("id","actor_admin_id","staff_id","action","before_json","after_json","occurred_at") VALUES(1,1,1,'created',NULL,'{"job_role":"hr_manager","username":"abdur-rahman-hr"}','2026-12-14 21:52:04');
INSERT INTO "staff_account_audit_events" ("id","actor_admin_id","staff_id","action","before_json","after_json","occurred_at") VALUES(2,1,1,'role_changed','{"job_role":"hr_manager"}','{"job_role":"hr_manager"}','2026-12-14 21:58:18');
INSERT INTO "staff_account_audit_events" ("id","actor_admin_id","staff_id","action","before_json","after_json","occurred_at") VALUES(3,1,1,'role_changed','{"job_role":"hr_manager"}','{"job_role":"hr_manager"}','2026-12-14 21:58:32');
INSERT INTO "staff_account_audit_events" ("id","actor_admin_id","staff_id","action","before_json","after_json","occurred_at") VALUES(4,1,2,'created',NULL,'{"job_role":"manager","username":"demo_manager","source":"demo-bulk-import"}','2026-12-15 13:35:03');
INSERT INTO "staff_account_audit_events" ("id","actor_admin_id","staff_id","action","before_json","after_json","occurred_at") VALUES(5,1,3,'created',NULL,'{"job_role":"assistant_manager","username":"demo_assistant_manager","source":"demo-bulk-import"}','2026-12-15 13:35:03');
INSERT INTO "staff_account_audit_events" ("id","actor_admin_id","staff_id","action","before_json","after_json","occurred_at") VALUES(6,1,4,'created',NULL,'{"job_role":"marketing_manager","username":"demo_marketing_manager","source":"demo-bulk-import"}','2026-12-15 13:35:03');
INSERT INTO "staff_account_audit_events" ("id","actor_admin_id","staff_id","action","before_json","after_json","occurred_at") VALUES(7,1,5,'created',NULL,'{"job_role":"assistant_marketing_manager","username":"demo_assistant_marketing_manager","source":"demo-bulk-import"}','2026-12-15 13:35:03');
INSERT INTO "staff_account_audit_events" ("id","actor_admin_id","staff_id","action","before_json","after_json","occurred_at") VALUES(8,1,6,'created',NULL,'{"job_role":"hr_manager","username":"demo_hr_manager","source":"demo-bulk-import"}','2026-12-15 13:35:03');
INSERT INTO "staff_account_audit_events" ("id","actor_admin_id","staff_id","action","before_json","after_json","occurred_at") VALUES(9,1,7,'created',NULL,'{"job_role":"operations_manager","username":"demo_operations_manager","source":"demo-bulk-import"}','2026-12-15 13:35:03');
INSERT INTO "staff_account_audit_events" ("id","actor_admin_id","staff_id","action","before_json","after_json","occurred_at") VALUES(10,1,8,'created',NULL,'{"job_role":"accounts_manager","username":"demo_accounts_manager","source":"demo-bulk-import"}','2026-12-15 13:35:03');
INSERT INTO "staff_account_audit_events" ("id","actor_admin_id","staff_id","action","before_json","after_json","occurred_at") VALUES(11,1,9,'created',NULL,'{"job_role":"hr_assistant","username":"demo_hr_assistant","source":"demo-bulk-import"}','2026-12-15 13:35:03');
INSERT INTO "staff_account_audit_events" ("id","actor_admin_id","staff_id","action","before_json","after_json","occurred_at") VALUES(12,1,10,'created',NULL,'{"job_role":"marketing_assistant","username":"demo_marketing_assistant","source":"demo-bulk-import"}','2026-12-15 13:35:03');
INSERT INTO "staff_account_audit_events" ("id","actor_admin_id","staff_id","action","before_json","after_json","occurred_at") VALUES(13,1,11,'created',NULL,'{"job_role":"general_assistant","username":"demo_general_assistant","source":"demo-bulk-import"}','2026-12-15 13:35:03');
INSERT INTO "staff_account_audit_events" ("id","actor_admin_id","staff_id","action","before_json","after_json","occurred_at") VALUES(14,1,12,'created',NULL,'{"job_role":"customer_support_assistant","username":"demo_customer_support_assistant","source":"demo-bulk-import"}','2026-12-15 13:35:03');
INSERT INTO "staff_account_audit_events" ("id","actor_admin_id","staff_id","action","before_json","after_json","occurred_at") VALUES(15,1,13,'created',NULL,'{"job_role":"accounts_assistant","username":"demo_accounts_assistant","source":"demo-bulk-import"}','2026-12-15 13:35:03');
INSERT INTO "staff_account_audit_events" ("id","actor_admin_id","staff_id","action","before_json","after_json","occurred_at") VALUES(16,1,14,'created',NULL,'{"job_role":"inventory_assistant","username":"demo_inventory_assistant","source":"demo-bulk-import"}','2026-12-15 13:35:03');
INSERT INTO "staff_account_audit_events" ("id","actor_admin_id","staff_id","action","before_json","after_json","occurred_at") VALUES(17,1,15,'created',NULL,'{"job_role":"staff","username":"demo_staff","source":"demo-bulk-import"}','2026-12-15 13:35:03');
INSERT INTO "staff_account_audit_events" ("id","actor_admin_id","staff_id","action","before_json","after_json","occurred_at") VALUES(18,1,16,'created',NULL,'{"job_role":"staff_supervisor","username":"demo_staff_supervisor","source":"demo-bulk-import"}','2026-12-15 13:35:03');
INSERT INTO "staff_account_audit_events" ("id","actor_admin_id","staff_id","action","before_json","after_json","occurred_at") VALUES(19,1,17,'created',NULL,'{"job_role":"transport_manager","username":"demo_transport_manager","source":"demo-bulk-import"}','2026-12-15 13:35:03');
INSERT INTO "staff_account_audit_events" ("id","actor_admin_id","staff_id","action","before_json","after_json","occurred_at") VALUES(20,1,18,'created',NULL,'{"job_role":"sales_manager","username":"demo_sales_manager","source":"demo-bulk-import"}','2026-12-15 13:35:03');
INSERT INTO "staff_account_audit_events" ("id","actor_admin_id","staff_id","action","before_json","after_json","occurred_at") VALUES(21,1,19,'created',NULL,'{"job_role":"sales_supervisor","username":"demo_sales_supervisor","source":"demo-bulk-import"}','2026-12-15 13:35:03');
CREATE TABLE staff_access_requests (
 id INTEGER PRIMARY KEY AUTOINCREMENT, staff_id INTEGER NOT NULL, requested_permissions_json TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
 reviewed_by INTEGER, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, reviewed_at TEXT,
 FOREIGN KEY(staff_id) REFERENCES staff_accounts(id), FOREIGN KEY(reviewed_by) REFERENCES users(id)
);
CREATE TABLE staff_team_assignments (
 id INTEGER PRIMARY KEY AUTOINCREMENT, manager_staff_id INTEGER NOT NULL, member_staff_id INTEGER NOT NULL,
 assigned_by INTEGER NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE(manager_staff_id,member_staff_id), CHECK(manager_staff_id <> member_staff_id),
 FOREIGN KEY(manager_staff_id) REFERENCES staff_accounts(id), FOREIGN KEY(member_staff_id) REFERENCES staff_accounts(id),
 FOREIGN KEY(assigned_by) REFERENCES users(id)
);
CREATE TABLE staff_work_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  item_type TEXT NOT NULL CHECK(item_type IN ('task','campaign','content')),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  assigned_staff_id INTEGER,
  created_by_admin_id INTEGER,
  created_by_staff_id INTEGER,
  status TEXT NOT NULL DEFAULT 'assigned' CHECK(status IN ('draft','assigned','in_progress','submitted','approved','rejected','blocked')),
  priority TEXT NOT NULL DEFAULT 'normal' CHECK(priority IN ('low','normal','high','urgent')),
  due_at TEXT,
  review_note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  submitted_at TEXT,
  reviewed_at TEXT,
  reviewed_by INTEGER,
  FOREIGN KEY(assigned_staff_id) REFERENCES staff_accounts(id),
  FOREIGN KEY(created_by_admin_id) REFERENCES users(id),
  FOREIGN KEY(created_by_staff_id) REFERENCES staff_accounts(id),
  FOREIGN KEY(reviewed_by) REFERENCES users(id)
);
CREATE TABLE staff_work_item_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  work_item_id INTEGER NOT NULL,
  actor_role TEXT NOT NULL CHECK(actor_role IN ('admin','staff')),
  actor_id INTEGER NOT NULL,
  event_type TEXT NOT NULL,
  details_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(work_item_id) REFERENCES staff_work_items(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS "staff_access_grants" (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  staff_id INTEGER NOT NULL,
  permission_key TEXT NOT NULL CHECK(permission_key IN (
    'riders.manage',
    'riders.earnings.view',
    'riders.audit.view',
    'buyers.view',
    'accounts.manage',
    'accounts.create',
    'accounts.delete',
    'history.delivery.view',
    'history.vendor.view',
    'history.buyer.view',
    'delivery.daily_report',
    'vendors.view',
    'vendors.manage',
    'delivery.assign',
    'riders.payout',
    'cod.view',
    'cod.verify',
    'payments.view',
    'orders.all.view',
    'orders.pending.view',
    'orders.update',
    'products.view',
    'products.approve',
    'products.manage',
    'team.members.view',
    'team.history.view'
  )),
  granted_by INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(staff_id,permission_key),
  FOREIGN KEY(staff_id) REFERENCES staff_accounts(id),
  FOREIGN KEY(granted_by) REFERENCES users(id)
);
CREATE TABLE additional_admin_access_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  parent_super_admin_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  requested_permissions_json TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  review_note TEXT,
  reviewed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed_at TEXT
);
INSERT INTO "additional_admin_access_requests" ("id","admin_user_id","parent_super_admin_id","requested_permissions_json","status","review_note","reviewed_by","created_at","reviewed_at") VALUES(1,18,1,'["buyers.view"]','rejected','Staging rejection test',1,'2026-12-17 18:27:18','2026-12-17 18:27:19');
INSERT INTO "additional_admin_access_requests" ("id","admin_user_id","parent_super_admin_id","requested_permissions_json","status","review_note","reviewed_by","created_at","reviewed_at") VALUES(2,18,1,'["buyers.view"]','approved','Staging approval test',1,'2026-12-17 18:27:19','2026-12-17 18:27:20');
INSERT INTO "additional_admin_access_requests" ("id","admin_user_id","parent_super_admin_id","requested_permissions_json","status","review_note","reviewed_by","created_at","reviewed_at") VALUES(3,18,1,'["buyers.view","riders.manage","products.view","products.approve"]','pending',NULL,NULL,'2026-12-17 18:34:37',NULL);
DELETE FROM sqlite_sequence;
INSERT INTO "sqlite_sequence" ("name","seq") VALUES('users',20);
INSERT INTO "sqlite_sequence" ("name","seq") VALUES('otp_request_log',12);
INSERT INTO "sqlite_sequence" ("name","seq") VALUES('vendor_profiles',4);
INSERT INTO "sqlite_sequence" ("name","seq") VALUES('products',18);
INSERT INTO "sqlite_sequence" ("name","seq") VALUES('orders',15);
INSERT INTO "sqlite_sequence" ("name","seq") VALUES('order_items',15);
INSERT INTO "sqlite_sequence" ("name","seq") VALUES('payments',15);
INSERT INTO "sqlite_sequence" ("name","seq") VALUES('delivery_profiles',2);
INSERT INTO "sqlite_sequence" ("name","seq") VALUES('delivery_collections',6);
INSERT INTO "sqlite_sequence" ("name","seq") VALUES('delivery_commissions',6);
INSERT INTO "sqlite_sequence" ("name","seq") VALUES('admin_audit_logs',3);
INSERT INTO "sqlite_sequence" ("name","seq") VALUES('checkout_otp_request_log',4);
INSERT INTO "sqlite_sequence" ("name","seq") VALUES('admin_audit_log',8);
INSERT INTO "sqlite_sequence" ("name","seq") VALUES('password_reset_request_log',3);
INSERT INTO "sqlite_sequence" ("name","seq") VALUES('signup_otp_request_log',2);
INSERT INTO "sqlite_sequence" ("name","seq") VALUES('buyer_addresses',2);
INSERT INTO "sqlite_sequence" ("name","seq") VALUES('account_profile_history',17);
INSERT INTO "sqlite_sequence" ("name","seq") VALUES('staff_accounts',19);
INSERT INTO "sqlite_sequence" ("name","seq") VALUES('staff_account_audit_events',21);
INSERT INTO "sqlite_sequence" ("name","seq") VALUES('staff_access_requests',0);
INSERT INTO "sqlite_sequence" ("name","seq") VALUES('staff_team_assignments',0);
INSERT INTO "sqlite_sequence" ("name","seq") VALUES('staff_access_grants',0);
INSERT INTO "sqlite_sequence" ("name","seq") VALUES('vendor_audit_events',2);
INSERT INTO "sqlite_sequence" ("name","seq") VALUES('additional_admin_access_requests',3);
CREATE INDEX idx_otp_created_at ON otp_verifications(created_at);
CREATE INDEX idx_otp_request_phone_created ON otp_request_log(phone,created_at);
CREATE INDEX idx_orders_delivery_man ON orders(delivery_man_id);
CREATE INDEX idx_order_items_vendor ON order_items(vendor_id);
CREATE INDEX idx_products_status ON products(status);
CREATE INDEX idx_products_vendor ON products(vendor_id);
CREATE INDEX idx_orders_buyer ON orders(buyer_id);
CREATE UNIQUE INDEX idx_delivery_collections_order_unique ON delivery_collections(order_id);
CREATE INDEX idx_payment_transactions_order
  ON payment_transactions(order_id, created_at DESC);
CREATE INDEX idx_payment_transactions_provider_status
  ON payment_transactions(provider, transaction_status, created_at);
CREATE INDEX idx_payment_webhook_reference
  ON payment_webhook_events(provider, merchant_reference);
CREATE INDEX idx_payment_refunds_transaction
  ON payment_refunds(payment_transaction_id, requested_at DESC);
CREATE INDEX idx_delivery_commissions_rider_date
  ON delivery_commissions(delivery_man_id, earned_at);
CREATE INDEX idx_delivery_payouts_rider_date
  ON delivery_payouts(delivery_man_id, paid_at);
CREATE INDEX idx_delivery_payout_items_payout
  ON delivery_payout_items(payout_id);
CREATE INDEX idx_delivery_audit_rider_date
  ON delivery_audit_events(delivery_man_id, occurred_at DESC, id DESC);
CREATE INDEX idx_delivery_audit_order_date
  ON delivery_audit_events(order_id, occurred_at DESC, id DESC);
CREATE INDEX idx_delivery_audit_type_date
  ON delivery_audit_events(event_type, occurred_at DESC, id DESC);
CREATE INDEX idx_orders_rider_cancelled
ON orders(delivery_man_id, order_status, cancelled_at);
CREATE UNIQUE INDEX idx_admin_accounts_username ON admin_accounts(username COLLATE NOCASE);
CREATE INDEX idx_admin_accounts_status ON admin_accounts(status, access_level);
CREATE INDEX idx_admin_audit_logs_created ON admin_audit_logs(created_at DESC);
CREATE INDEX idx_admin_audit_logs_actor ON admin_audit_logs(actor_admin_id, id DESC);
CREATE INDEX idx_admin_access_type_active
  ON admin_access(admin_type,is_active);
CREATE UNIQUE INDEX idx_admin_single_super_admin
  ON admin_access(admin_type) WHERE admin_type='super_admin';
CREATE INDEX idx_admin_audit_log_created
  ON admin_audit_log(created_at DESC);
CREATE INDEX idx_orders_delivery_acceptance
  ON orders(delivery_man_id, delivery_acceptance_status, order_status);
CREATE INDEX idx_checkout_otp_request_phone_created
  ON checkout_otp_request_log(phone,created_at);
CREATE INDEX idx_signup_otp_expiry
  ON signup_otp_verifications(channel, expires_at);
CREATE INDEX idx_signup_otp_destination_created
  ON signup_otp_request_log(channel, destination, created_at);
CREATE INDEX idx_signup_otp_ip_created
  ON signup_otp_request_log(channel, ip_hash, created_at);
CREATE INDEX idx_auth_sessions_user_active
  ON auth_sessions(user_id,revoked_at,expires_at);
CREATE INDEX idx_auth_sessions_expiry
  ON auth_sessions(expires_at);
CREATE INDEX idx_password_reset_user_expiry
  ON password_reset_challenges(user_id,expires_at);
CREATE INDEX idx_password_reset_email_date
  ON password_reset_request_log(email_key,created_at);
CREATE INDEX idx_password_reset_ip_date
  ON password_reset_request_log(ip_key,created_at);
CREATE INDEX idx_buyer_addresses_owner
  ON buyer_addresses(buyer_id, is_default DESC, updated_at DESC);
CREATE UNIQUE INDEX idx_buyer_addresses_one_default
  ON buyer_addresses(buyer_id) WHERE is_default=1;
CREATE INDEX idx_vendor_audit_vendor_date
  ON vendor_audit_events(vendor_user_id, occurred_at DESC, id DESC);
CREATE INDEX idx_vendor_audit_type_date
  ON vendor_audit_events(event_type, occurred_at DESC, id DESC);
CREATE INDEX idx_buyer_audit_buyer_date
  ON buyer_audit_events(buyer_user_id, occurred_at DESC, id DESC);
CREATE INDEX idx_buyer_audit_type_date
  ON buyer_audit_events(event_type, occurred_at DESC, id DESC);
CREATE INDEX idx_users_role_account_status_created
  ON users(role,account_status,created_at DESC,id DESC);
CREATE INDEX idx_admin_account_audit_target_date
  ON admin_account_audit_events(target_user_id,occurred_at DESC,id DESC);
CREATE INDEX idx_admin_account_audit_actor_date
  ON admin_account_audit_events(actor_user_id,occurred_at DESC,id DESC);
CREATE INDEX idx_account_profile_history_role_date
  ON account_profile_history(profile_role, occurred_at DESC, id DESC);
CREATE INDEX idx_account_profile_history_user_date
  ON account_profile_history(user_id, occurred_at DESC, id DESC);
CREATE INDEX idx_staff_accounts_role_status
  ON staff_accounts(job_role,account_status,created_at DESC);
CREATE INDEX idx_staff_sessions_user_active ON staff_auth_sessions(staff_id,revoked_at,expires_at);
CREATE INDEX idx_staff_audit_staff_date ON staff_account_audit_events(staff_id,occurred_at DESC,id DESC);
CREATE INDEX idx_staff_access_requests_status_date ON staff_access_requests(status,created_at);
CREATE INDEX idx_staff_access_requests_staff ON staff_access_requests(staff_id,created_at DESC);
CREATE INDEX idx_staff_team_manager ON staff_team_assignments(manager_staff_id);
CREATE INDEX idx_staff_team_member ON staff_team_assignments(member_staff_id);
CREATE INDEX idx_staff_work_items_assignee_status
  ON staff_work_items(assigned_staff_id,status,due_at,id);
CREATE INDEX idx_staff_work_items_type_status
  ON staff_work_items(item_type,status,created_at DESC);
CREATE INDEX idx_staff_work_item_events_item_date
  ON staff_work_item_events(work_item_id,created_at DESC,id DESC);
CREATE INDEX idx_staff_access_grants_staff_permission
  ON staff_access_grants(staff_id,permission_key);
CREATE INDEX idx_additional_admin_access_requests_parent_status
  ON additional_admin_access_requests(parent_super_admin_id, status, created_at DESC);
CREATE INDEX idx_additional_admin_access_requests_admin_created
  ON additional_admin_access_requests(admin_user_id, created_at DESC);
CREATE TRIGGER order_items_stock_guard BEFORE INSERT ON order_items FOR EACH ROW BEGIN   SELECT CASE     WHEN NOT EXISTS (       SELECT 1 FROM products       WHERE id = NEW.product_id         AND status = 'approved'         AND stock >= NEW.quantity     ) THEN RAISE(ABORT, 'stock_guard: insufficient or unavailable stock')   END; END;
CREATE TRIGGER admin_additional_parent_guard_insert
BEFORE INSERT ON admin_access
WHEN NEW.admin_type='additional_admin'
 AND NOT EXISTS (
   SELECT 1 FROM admin_access a
   WHERE a.user_id=NEW.parent_super_admin_id
     AND a.admin_type='super_admin' AND a.is_active=1
 )
BEGIN
  SELECT RAISE(ABORT,'additional_admin_parent_must_be_active_super_admin');
END;
CREATE TRIGGER admin_additional_parent_guard_update
BEFORE UPDATE OF admin_type,parent_super_admin_id ON admin_access
WHEN NEW.admin_type='additional_admin'
 AND NOT EXISTS (
   SELECT 1 FROM admin_access a
   WHERE a.user_id=NEW.parent_super_admin_id
     AND a.admin_type='super_admin' AND a.is_active=1
 )
BEGIN
  SELECT RAISE(ABORT,'additional_admin_parent_must_be_active_super_admin');
END;
CREATE TRIGGER admin_audit_log_prevent_update
BEFORE UPDATE ON admin_audit_log
BEGIN
  SELECT RAISE(ABORT,'admin_audit_log_is_append_only');
END;
CREATE TRIGGER admin_audit_log_prevent_delete
BEFORE DELETE ON admin_audit_log
BEGIN
  SELECT RAISE(ABORT,'admin_audit_log_is_append_only');
END;
CREATE TRIGGER delivery_audit_events_prevent_update
BEFORE UPDATE ON delivery_audit_events
BEGIN
  SELECT RAISE(ABORT,'delivery_audit_events_is_append_only');
END;
CREATE TRIGGER delivery_audit_events_prevent_delete
BEFORE DELETE ON delivery_audit_events
BEGIN
  SELECT RAISE(ABORT,'delivery_audit_events_is_append_only');
END;
CREATE TRIGGER orders_rider_acceptance_audit
AFTER UPDATE OF delivery_acceptance_status ON orders
WHEN OLD.delivery_acceptance_status='pending'
 AND NEW.delivery_acceptance_status='accepted'
BEGIN
  INSERT INTO delivery_audit_events
    (order_id,delivery_man_id,actor_user_id,actor_role,event_type,previous_value,new_value,details_json)
  VALUES
    (NEW.id,NEW.delivery_man_id,NEW.delivery_man_id,'delivery_man',
     'delivery_status_changed','pending','accepted',
     '{"source":"rider_acceptance"}');
END;
CREATE TRIGGER vendor_audit_events_prevent_update
BEFORE UPDATE ON vendor_audit_events
BEGIN SELECT RAISE(ABORT,'vendor_audit_events_is_append_only'); END;
CREATE TRIGGER vendor_audit_events_prevent_delete
BEFORE DELETE ON vendor_audit_events
BEGIN SELECT RAISE(ABORT,'vendor_audit_events_is_append_only'); END;
CREATE TRIGGER buyer_audit_events_prevent_update
BEFORE UPDATE ON buyer_audit_events
BEGIN SELECT RAISE(ABORT,'buyer_audit_events_is_append_only'); END;
CREATE TRIGGER buyer_audit_events_prevent_delete
BEFORE DELETE ON buyer_audit_events
BEGIN SELECT RAISE(ABORT,'buyer_audit_events_is_append_only'); END;
CREATE TRIGGER vendor_profile_created_audit
AFTER INSERT ON vendor_profiles
BEGIN
  INSERT INTO vendor_audit_events
    (vendor_user_id,actor_role,event_type,reference_type,reference_id,new_value,details_json)
  VALUES
    (NEW.user_id,'system','vendor_profile_created','vendor_profile',NEW.id,
     NEW.approval_status,'{"source":"database_trigger"}');
END;
CREATE TRIGGER vendor_profile_status_audit
AFTER UPDATE OF approval_status ON vendor_profiles
WHEN OLD.approval_status IS NOT NEW.approval_status
BEGIN
  INSERT INTO vendor_audit_events
    (vendor_user_id,actor_role,event_type,reference_type,reference_id,previous_value,new_value,details_json)
  VALUES
    (NEW.user_id,'system','vendor_approval_status_changed','vendor_profile',NEW.id,
     OLD.approval_status,NEW.approval_status,'{"source":"database_trigger"}');
END;
CREATE TRIGGER vendor_profile_details_audit
AFTER UPDATE OF shop_name,shop_description,address,commission_rate ON vendor_profiles
WHEN OLD.shop_name IS NOT NEW.shop_name
  OR OLD.shop_description IS NOT NEW.shop_description
  OR OLD.address IS NOT NEW.address
  OR OLD.commission_rate IS NOT NEW.commission_rate
BEGIN
  INSERT INTO vendor_audit_events
    (vendor_user_id,actor_role,event_type,reference_type,reference_id,previous_value,new_value,details_json)
  VALUES
    (NEW.user_id,'system','vendor_profile_updated','vendor_profile',NEW.id,
     json_object('shop_name',OLD.shop_name,'shop_description',OLD.shop_description,'address',OLD.address,'commission_rate',OLD.commission_rate),
     json_object('shop_name',NEW.shop_name,'shop_description',NEW.shop_description,'address',NEW.address,'commission_rate',NEW.commission_rate),
     '{"source":"database_trigger"}');
END;
CREATE TRIGGER vendor_product_created_audit
AFTER INSERT ON products
BEGIN
  INSERT INTO vendor_audit_events
    (vendor_user_id,actor_role,event_type,reference_type,reference_id,new_value,details_json)
  VALUES
    (NEW.vendor_id,'system','product_created','product',NEW.id,NEW.status,
     '{"source":"database_trigger"}');
END;
CREATE TRIGGER vendor_product_status_audit
AFTER UPDATE OF status ON products
WHEN OLD.status IS NOT NEW.status
BEGIN
  INSERT INTO vendor_audit_events
    (vendor_user_id,actor_role,event_type,reference_type,reference_id,previous_value,new_value,details_json)
  VALUES
    (NEW.vendor_id,'system','product_status_changed','product',NEW.id,
     OLD.status,NEW.status,'{"source":"database_trigger"}');
END;
CREATE TRIGGER vendor_product_details_audit
AFTER UPDATE OF name,description,price,stock,image_url,category ON products
WHEN OLD.name IS NOT NEW.name OR OLD.description IS NOT NEW.description
  OR OLD.price IS NOT NEW.price OR OLD.stock IS NOT NEW.stock
  OR OLD.image_url IS NOT NEW.image_url OR OLD.category IS NOT NEW.category
BEGIN
  INSERT INTO vendor_audit_events
    (vendor_user_id,actor_role,event_type,reference_type,reference_id,previous_value,new_value,details_json)
  VALUES
    (NEW.vendor_id,'system','product_updated','product',NEW.id,
     json_object('name',OLD.name,'description',OLD.description,'price',OLD.price,'stock',OLD.stock,'image_url',OLD.image_url,'category',OLD.category),
     json_object('name',NEW.name,'description',NEW.description,'price',NEW.price,'stock',NEW.stock,'image_url',NEW.image_url,'category',NEW.category),
     '{"source":"database_trigger"}');
END;
CREATE TRIGGER buyer_order_created_audit
AFTER INSERT ON orders
BEGIN
  INSERT INTO buyer_audit_events
    (buyer_user_id,actor_role,event_type,reference_type,reference_id,new_value,details_json)
  VALUES
    (NEW.buyer_id,'system','order_placed','order',NEW.id,NEW.order_status,
     '{"source":"database_trigger"}');
END;
CREATE TRIGGER buyer_order_status_audit
AFTER UPDATE OF order_status ON orders
WHEN OLD.order_status IS NOT NEW.order_status
BEGIN
  INSERT INTO buyer_audit_events
    (buyer_user_id,actor_role,event_type,reference_type,reference_id,previous_value,new_value,details_json)
  VALUES
    (NEW.buyer_id,'system',
     CASE WHEN NEW.order_status='cancelled' THEN 'order_cancelled' ELSE 'order_status_changed' END,
     'order',NEW.id,OLD.order_status,NEW.order_status,'{"source":"database_trigger"}');
END;
CREATE TRIGGER buyer_order_payment_audit
AFTER UPDATE OF payment_status ON orders
WHEN OLD.payment_status IS NOT NEW.payment_status
BEGIN
  INSERT INTO buyer_audit_events
    (buyer_user_id,actor_role,event_type,reference_type,reference_id,previous_value,new_value,details_json)
  VALUES
    (NEW.buyer_id,'system','order_payment_status_changed','order',NEW.id,
     OLD.payment_status,NEW.payment_status,'{"source":"database_trigger"}');
END;
CREATE TRIGGER buyer_profile_details_audit
AFTER UPDATE OF name,email,phone ON users
WHEN OLD.role='buyer' AND NEW.role='buyer'
  AND (OLD.name IS NOT NEW.name OR OLD.email IS NOT NEW.email OR OLD.phone IS NOT NEW.phone)
BEGIN
  INSERT INTO buyer_audit_events
    (buyer_user_id,actor_user_id,actor_role,event_type,reference_type,reference_id,previous_value,new_value,details_json)
  VALUES
    (NEW.id,NEW.id,'buyer','buyer_profile_updated','user',NEW.id,
     json_object('name',OLD.name,'email',OLD.email,'phone',OLD.phone),
     json_object('name',NEW.name,'email',NEW.email,'phone',NEW.phone),
     '{"source":"database_trigger"}');
END;
CREATE TRIGGER buyer_address_created_audit
AFTER INSERT ON buyer_addresses
BEGIN
  INSERT INTO buyer_audit_events
    (buyer_user_id,actor_user_id,actor_role,event_type,reference_type,reference_id,new_value,details_json)
  VALUES
    (NEW.buyer_id,NEW.buyer_id,'buyer','delivery_address_added','buyer_address',NEW.id,
     NEW.address_label,'{"source":"database_trigger"}');
END;
CREATE TRIGGER buyer_address_updated_audit
AFTER UPDATE OF address_label,recipient_name,phone,address_line,area,city,postal_code,delivery_instructions,is_default ON buyer_addresses
WHEN OLD.address_label IS NOT NEW.address_label OR OLD.recipient_name IS NOT NEW.recipient_name
  OR OLD.phone IS NOT NEW.phone OR OLD.address_line IS NOT NEW.address_line
  OR OLD.area IS NOT NEW.area OR OLD.city IS NOT NEW.city
  OR OLD.postal_code IS NOT NEW.postal_code OR OLD.delivery_instructions IS NOT NEW.delivery_instructions
  OR OLD.is_default IS NOT NEW.is_default
BEGIN
  INSERT INTO buyer_audit_events
    (buyer_user_id,actor_user_id,actor_role,event_type,reference_type,reference_id,previous_value,new_value,details_json)
  VALUES
    (NEW.buyer_id,NEW.buyer_id,'buyer','delivery_address_updated','buyer_address',NEW.id,
     json_object('address_label',OLD.address_label,'recipient_name',OLD.recipient_name,'phone',OLD.phone,'address_line',OLD.address_line,'area',OLD.area,'city',OLD.city,'postal_code',OLD.postal_code,'delivery_instructions',OLD.delivery_instructions,'is_default',OLD.is_default),
     json_object('address_label',NEW.address_label,'recipient_name',NEW.recipient_name,'phone',NEW.phone,'address_line',NEW.address_line,'area',NEW.area,'city',NEW.city,'postal_code',NEW.postal_code,'delivery_instructions',NEW.delivery_instructions,'is_default',NEW.is_default),
     '{"source":"database_trigger"}');
END;
CREATE TRIGGER buyer_address_deleted_audit
AFTER DELETE ON buyer_addresses
BEGIN
  INSERT INTO buyer_audit_events
    (buyer_user_id,actor_user_id,actor_role,event_type,reference_type,reference_id,previous_value,details_json)
  VALUES
    (OLD.buyer_id,NULL,'buyer','delivery_address_deleted','buyer_address',OLD.id,
     OLD.address_label,'{"source":"database_trigger"}');
END;
CREATE TRIGGER vendor_account_created_audit
AFTER INSERT ON users
WHEN NEW.role='vendor'
BEGIN
  INSERT INTO vendor_audit_events
    (vendor_user_id,actor_role,event_type,reference_type,reference_id,new_value,details_json)
  VALUES
    (NEW.id,'system','vendor_account_created','user',NEW.id,NEW.role,
     '{"source":"database_trigger"}');
END;
CREATE TRIGGER buyer_account_created_audit
AFTER INSERT ON users
WHEN NEW.role='buyer'
BEGIN
  INSERT INTO buyer_audit_events
    (buyer_user_id,actor_role,event_type,reference_type,reference_id,new_value,details_json)
  VALUES
    (NEW.id,'system','buyer_account_created','user',NEW.id,NEW.role,
     '{"source":"database_trigger"}');
END;
CREATE TRIGGER admin_account_audit_events_prevent_update
BEFORE UPDATE ON admin_account_audit_events
BEGIN
  SELECT RAISE(ABORT,'admin_account_audit_events_is_append_only');
END;
CREATE TRIGGER admin_account_audit_events_prevent_delete
BEFORE DELETE ON admin_account_audit_events
BEGIN
  SELECT RAISE(ABORT,'admin_account_audit_events_is_append_only');
END;
CREATE TRIGGER users_buyer_account_status_audit
AFTER UPDATE OF account_status ON users
WHEN NEW.role='buyer' AND OLD.account_status IS NOT NEW.account_status
BEGIN
  INSERT INTO buyer_audit_events
    (buyer_user_id,actor_user_id,actor_role,event_type,reference_type,reference_id,previous_value,new_value,details_json)
  VALUES
    (NEW.id,NEW.account_status_updated_by,'admin','buyer_account_status_changed','user',NEW.id,
     OLD.account_status,NEW.account_status,'{"source":"admin_account_management"}');
END;
CREATE TRIGGER users_vendor_account_status_audit
AFTER UPDATE OF account_status ON users
WHEN NEW.role='vendor' AND OLD.account_status IS NOT NEW.account_status
BEGIN
  INSERT INTO vendor_audit_events
    (vendor_user_id,actor_user_id,actor_role,event_type,reference_type,reference_id,previous_value,new_value,details_json)
  VALUES
    (NEW.id,NEW.account_status_updated_by,'admin','vendor_account_status_changed','user',NEW.id,
     OLD.account_status,NEW.account_status,'{"source":"admin_account_management"}');
END;
CREATE TRIGGER account_profile_history_prevent_update
BEFORE UPDATE ON account_profile_history
BEGIN SELECT RAISE(ABORT,'account_profile_history_is_append_only'); END;
CREATE TRIGGER account_profile_history_prevent_delete
BEFORE DELETE ON account_profile_history
BEGIN SELECT RAISE(ABORT,'account_profile_history_is_append_only'); END;
CREATE TRIGGER account_profile_history_vendor_biodata_update
AFTER UPDATE OF shop_name, shop_description, address ON vendor_profiles
WHEN OLD.shop_name IS NOT NEW.shop_name
  OR OLD.shop_description IS NOT NEW.shop_description
  OR OLD.address IS NOT NEW.address
BEGIN
  INSERT INTO account_profile_history
    (user_id, profile_role, event_type, before_json, after_json, occurred_at)
  SELECT
    NEW.user_id, 'vendor', 'profile_updated',
    json_object('name',u.name,'email',u.email,'phone',u.phone,
      'address',OLD.address,'shop_name',OLD.shop_name,'shop_description',OLD.shop_description),
    json_object('name',u.name,'email',u.email,'phone',u.phone,
      'address',NEW.address,'shop_name',NEW.shop_name,'shop_description',NEW.shop_description),
    CURRENT_TIMESTAMP
  FROM users u WHERE u.id=NEW.user_id AND u.role='vendor';
END;
CREATE TRIGGER account_profile_history_rider_biodata_update
AFTER UPDATE OF vehicle_type, vehicle_number, address ON delivery_profiles
WHEN OLD.vehicle_type IS NOT NEW.vehicle_type
  OR OLD.vehicle_number IS NOT NEW.vehicle_number
  OR OLD.address IS NOT NEW.address
BEGIN
  INSERT INTO account_profile_history
    (user_id, profile_role, event_type, before_json, after_json, occurred_at)
  SELECT
    NEW.user_id, 'delivery_man', 'profile_updated',
    json_object('name',u.name,'email',u.email,'phone',u.phone,
      'address',OLD.address,'vehicle_type',OLD.vehicle_type,'vehicle_number',OLD.vehicle_number),
    json_object('name',u.name,'email',u.email,'phone',u.phone,
      'address',NEW.address,'vehicle_type',NEW.vehicle_type,'vehicle_number',NEW.vehicle_number),
    CURRENT_TIMESTAMP
  FROM users u WHERE u.id=NEW.user_id AND u.role='delivery_man';
END;
CREATE TRIGGER account_profile_history_buyer_address_insert
AFTER INSERT ON buyer_addresses
BEGIN
  INSERT INTO account_profile_history
    (user_id, profile_role, event_type, before_json, after_json, occurred_at)
  SELECT
    NEW.buyer_id, 'buyer', 'profile_updated', NULL,
    json_object('name',u.name,'email',u.email,'phone',u.phone,
      'address_label',NEW.address_label,'recipient_name',NEW.recipient_name,
      'address',trim(NEW.address_line || ', ' || NEW.area || ', ' || NEW.city ||
        CASE WHEN COALESCE(NEW.postal_code,'')<>'' THEN ' ' || NEW.postal_code ELSE '' END),
      'address_line',NEW.address_line,'area',NEW.area,'city',NEW.city,
      'postal_code',NEW.postal_code,'delivery_instructions',NEW.delivery_instructions,
      'is_default',NEW.is_default),
    CURRENT_TIMESTAMP
  FROM users u WHERE u.id=NEW.buyer_id AND u.role='buyer';
END;
CREATE TRIGGER account_profile_history_buyer_address_update
AFTER UPDATE OF address_label, recipient_name, phone, address_line, area, city,
  postal_code, delivery_instructions, is_default ON buyer_addresses
WHEN OLD.address_label IS NOT NEW.address_label
  OR OLD.recipient_name IS NOT NEW.recipient_name
  OR OLD.phone IS NOT NEW.phone
  OR OLD.address_line IS NOT NEW.address_line
  OR OLD.area IS NOT NEW.area
  OR OLD.city IS NOT NEW.city
  OR OLD.postal_code IS NOT NEW.postal_code
  OR OLD.delivery_instructions IS NOT NEW.delivery_instructions
  OR OLD.is_default IS NOT NEW.is_default
BEGIN
  INSERT INTO account_profile_history
    (user_id, profile_role, event_type, before_json, after_json, occurred_at)
  SELECT
    NEW.buyer_id, 'buyer', 'profile_updated',
    json_object('name',u.name,'email',u.email,'phone',u.phone,
      'address_label',OLD.address_label,'recipient_name',OLD.recipient_name,
      'address',trim(OLD.address_line || ', ' || OLD.area || ', ' || OLD.city ||
        CASE WHEN COALESCE(OLD.postal_code,'')<>'' THEN ' ' || OLD.postal_code ELSE '' END),
      'address_line',OLD.address_line,'area',OLD.area,'city',OLD.city,
      'postal_code',OLD.postal_code,'delivery_instructions',OLD.delivery_instructions,
      'is_default',OLD.is_default),
    json_object('name',u.name,'email',u.email,'phone',u.phone,
      'address_label',NEW.address_label,'recipient_name',NEW.recipient_name,
      'address',trim(NEW.address_line || ', ' || NEW.area || ', ' || NEW.city ||
        CASE WHEN COALESCE(NEW.postal_code,'')<>'' THEN ' ' || NEW.postal_code ELSE '' END),
      'address_line',NEW.address_line,'area',NEW.area,'city',NEW.city,
      'postal_code',NEW.postal_code,'delivery_instructions',NEW.delivery_instructions,
      'is_default',NEW.is_default),
    CURRENT_TIMESTAMP
  FROM users u WHERE u.id=NEW.buyer_id AND u.role='buyer';
END;
CREATE TRIGGER account_profile_history_buyer_address_delete
AFTER DELETE ON buyer_addresses
BEGIN
  INSERT INTO account_profile_history
    (user_id, profile_role, event_type, before_json, after_json, occurred_at)
  SELECT
    OLD.buyer_id, 'buyer', 'profile_updated',
    json_object('name',u.name,'email',u.email,'phone',u.phone,
      'address_label',OLD.address_label,'recipient_name',OLD.recipient_name,
      'address',trim(OLD.address_line || ', ' || OLD.area || ', ' || OLD.city ||
        CASE WHEN COALESCE(OLD.postal_code,'')<>'' THEN ' ' || OLD.postal_code ELSE '' END),
      'address_line',OLD.address_line,'area',OLD.area,'city',OLD.city,
      'postal_code',OLD.postal_code,'delivery_instructions',OLD.delivery_instructions,
      'is_default',OLD.is_default),
    json_object('name',u.name,'email',u.email,'phone',u.phone,'address_removed',1),
    CURRENT_TIMESTAMP
  FROM users u WHERE u.id=OLD.buyer_id AND u.role='buyer';
END;
