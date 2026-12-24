# Project-29 — Additional Admin Dashboard

## ভিত্তি
এই প্যাকেজটি উদ্ধার করা Project-27 extracted source-এর ওপর তৈরি। ব্যবহারকারীর নিশ্চিতকরণ অনুযায়ী Project-27 ও Project-28-এ প্রাসঙ্গিক কোনো পার্থক্য নেই বলে Project-27-কে কাজের ভিত্তি হিসেবে নেওয়া হয়েছে।

## Dashboard পরিবর্তন
- প্রদত্ত Additional Admin Dashboard wireframe অনুসারে পূর্ণ-প্রস্থ Header, Logo, centered title, Profile, language switch এবং Logout controls।
- বাম পাশের sidebar-এ শুধু সংরক্ষিত permission-এ অনুমোদিত page link দেখানো হয়; Management heading ইচ্ছাকৃতভাবে ফাঁকা রাখা হয়েছে।
- Staff, Rider, Buyer এবং Vendor History navigation cards। প্রতিটি card সংশ্লিষ্ট permission না থাকলে লুকানো থাকে।
- Additional Admin Workspace, Access Request action এবং Staff Access Requests & Team Assignment section।
- অনুমোদিত page link নতুন tab-এ খোলে এবং আগের নিরাপদ same-origin session handoff বজায় রাখে।
- Responsive desktop/tablet/mobile layout।

## Backend security
- Staff Access Request review-এর জন্য `staff.access.review` permission।
- Staff Team Assignment-এর জন্য `staff.team.assign` permission।
- `pages.staff.view` কেবল এই দুই নির্দিষ্ট capability-তে নির্ভর করে; এটি আর `accounts.manage` অনুমতি দেয় না।
- API authorization Worker-এর server-side permission registry দিয়ে যাচাই হয়। UI-তে লিংক লুকানোই একমাত্র নিরাপত্তা ব্যবস্থা নয়।

## Validation
- Worker JavaScript syntax check: PASS
- Admin Dashboard inline JavaScript syntax check: PASS
- 20 page permission + guard + Worker mapping regression check: PASS
- Additional Admin dashboard redesign + granular backend permission regression check: PASS
- ZIP integrity check: PASS

## সীমাবদ্ধতা
- Browser-based live acceptance test করা হয়নি।
- কোনো Cloudflare Worker/Pages deployment করা হয়নি।
- কোনো D1 migration চালানো হয়নি; Production বা Staging database পরিবর্তন করা হয়নি।
