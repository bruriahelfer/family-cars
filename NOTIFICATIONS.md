# התראות: הוראות

1. **Blaze:** ב-Firebase לחץ Upgrade (שמאל למטה) ועבור ל-Blaze. נדרש כרטיס אשראי. בשימוש משפחתי העלות היא בדרך כלל 0. הגדר Budget alert.
2. **VAPID:** ב-Project settings > Cloud Messaging > Web Push certificates העתק את המפתח (כפתור ההעתקה) והדבק ב-firebase-config.js במקום PASTE_VAPID_KEY. ודא ש-messagingSenderId ו-appId מולאו.
3. **Rules:** הדבק את firestore.rules המעודכן ב-Firestore > Rules ולחץ Publish.
4. **אזור:** ב-Firestore > Data ליד כותרת העמוד מופיע המיקום. ב-functions/index.js ערוך REGION בהתאם (europe-west1 לאירופה, me-west1 לתל אביב) ואת APP_URL לכתובת ב-GitHub Pages.
5. **פריסה** (פעם אחת, במחשב עם Node.js 20):
   - npm install -g firebase-tools
   - firebase login
   - בתיקייה הזאת: firebase use --add (בחר את הפרויקט)
   - cd functions && npm install && cd ..
   - firebase deploy --only functions
6. **GitHub:** העלה מחדש את index.html, firebase-config.js, firebase-messaging-sw.js ו-firestore.rules. מחק את sw.js הישן.
7. **בטלפון:** פתח את האפליקציה, לחץ 🔔 בראש המסך ואשר. ב-iPhone: קודם הוסף למסך הבית (iOS 16.4 ומעלה) ופתח משם.

מי מקבל מה: בקשת ילד ← ההורים. אישור או דחייה ← מי שביקש. בקשת הארכה ← ההורה ששם את שעת החזרה.
