# התראות: הוראות (בלי תשלום ובלי כרטיס אשראי)

ההתראות נשלחות דרך שרת קטן וחינמי ב-Cloudflare (Worker). Firebase נשאר בתוכנית Spark החינמית. אין צורך ב-Blaze וגם לא בהתקנת Node.js.

## 1. Firebase
1. **VAPID:** ב-Project settings > Cloud Messaging > Web Push certificates העתק את המפתח והדבק ב-firebase-config.js בשדה VAPID_KEY. (כבר נעשה אם כפתור ה-🔔 עובד.)
2. **Rules:** ודא שהתוכן של firestore.rules מודבק ב-Firestore > Rules ופורסם (Publish).
3. **API:** ב-Project settings > Cloud Messaging ודא ש-"Firebase Cloud Messaging API (V1)" במצב Enabled.
4. **מפתח לשרת:** ב-Project settings > Service accounts לחץ Generate new private key. יורד קובץ JSON.
   **הקובץ הזה סודי. לא מעלים אותו ל-GitHub ולא שולחים אותו לאף אחד.** משתמשים בו רק בשלב 2.4.

## 2. Cloudflare
1. פתח חשבון חינמי ב-dash.cloudflare.com (מייל וסיסמה בלבד).
2. Workers & Pages > Create > Worker (Hello World). תן שם, למשל fleet-push, ולחץ Deploy.
3. לחץ Edit code, מחק את מה שיש, הדבק את כל התוכן של worker/push-worker.js ולחץ Deploy.
4. ב-Settings > Variables and Secrets הוסף שניים:
   - `APP_URL` מסוג Text: כתובת האפליקציה ב-GitHub Pages, למשל https://USER.github.io/REPO/
   - `SERVICE_ACCOUNT` מסוג Secret: כל התוכן של קובץ ה-JSON משלב 1.4 (פותחים אותו ב-Notepad, מעתיקים הכול ומדביקים).
5. **בדיקה:** פתח בדפדפן את כתובת ה-Worker (נראית כמו https://fleet-push.NAME.workers.dev). צריך להופיע:
   `{"worker":"ok","APP_URL":"ok","SERVICE_ACCOUNT":"ok"}`. אם אחד מהם missing, חזור לשלב 4.

## 3. האפליקציה
1. ב-firebase-config.js הדבק את כתובת ה-Worker במקום PASTE_WORKER_URL.
2. העלה ל-GitHub את index.html ואת firebase-config.js המעודכנים. את firebase-messaging-sw.js אם עוד לא הועלה. מחק את sw.js הישן.
3. בכל טלפון: פתח את האפליקציה ובחר מי אתה (אפשר להחליף משתמש אחר כך בראש המסך, וההתראות עוברות לשם החדש). הטלפון ישאל פעם אחת אם לאפשר התראות: לאשר. מעבר לזה אין מה להדליק. ב-iPhone: קודם הוסף למסך הבית (iOS 16.4 ומעלה) ופתח משם.
4. אין כפתור הפעלה. אם התראות נחסמו בטעות, מאפשרים אותן בהגדרות הדפדפן או הטלפון עבור האתר.
5. אחרי כל שינוי ב-worker/push-worker.js צריך להדביק אותו מחדש ב-Cloudflare (Edit code > Deploy).

## מי מקבל מה
בקשת ילד ← ההורים. בקשת הורה ← ההורה השני. אישור או דחייה ← מי שביקש. בקשת הארכה ← ההורה ששם את שעת החזרה. הורה קבע שעת חזרה (או אישר הארכה) ← מי שהרכב אצלו.
מי שעשה את הפעולה לא מקבל עליה התראה, ולכן בודקים עם שני מכשירים ושני פרופילים.

## אם לא מגיעות התראות
- בטלפון שלא מקבל: לחץ על "🔔 בדיקת התראות" בראש המסך. ההודעה שמופיעה אומרת מה בדיוק נכשל (הרשאה חסומה, המכשיר לא רשום, או שגיאה מהשרת), ואם הכול תקין מגיעה התראת בדיקה למכשיר הזה בלבד.
- ב-Cloudflare, בעמוד ה-Worker, לשונית Logs מראה כל קריאה ושגיאה.
- ודא ש-APP_URL זהה לכתובת האפליקציה (אותו USER.github.io).
- ודא שההתראות מותרות בהגדרות הטלפון, גם לאתר וגם לדפדפן עצמו (Chrome) או לאפליקציה המותקנת.

התיקייה functions והקובץ firebase.json שייכים לגרסה הקודמת (Cloud Functions בתשלום) ואינם נחוצים יותר.
