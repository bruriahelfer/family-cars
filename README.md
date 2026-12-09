# ניהול נהגים ורכבים: התקנה

## 1. Firebase (מסד הנתונים המשותף, חינמי)
1. היכנס ל-console.firebase.google.com ולחץ Add project.
2. Build > Firestore Database > Create database. בחר מיקום באירופה ומצב Production.
3. בלשונית Rules הדבק את התוכן של firestore.rules ולחץ Publish.
4. Project settings > Your apps > סמל Web ‏(</>) > Register app.
5. העתק את בלוק firebaseConfig לתוך firebase-config.js, במקום ערכי ה-PASTE.

## 2. GitHub Pages
1. צור repository חדש ב-GitHub והעלה אליו את כל הקבצים, כולל התיקייה icons.
2. Settings > Pages > Deploy from a branch > main > / (root) > Save.
3. אחרי דקה הכתובת היא https://USER.github.io/REPO/

## 3. התקנה בטלפון
- אנדרואיד (Chrome): תפריט שלוש הנקודות > התקן אפליקציה.
- iPhone (Safari): כפתור השיתוף > הוסף למסך הבית.

## 4. קובץ APK (אנדרואיד)
1. היכנס ל-pwabuilder.com, הדבק את כתובת האתר ולחץ Start.
2. Package for stores > Android > הורד את ה-APK.
3. בטלפון מאשרים התקנה ממקור לא ידוע.

## אבטחה
הכללים ב-firestore.rules מאפשרים לכל מי שיש לו את הקישור לקרוא ולכתוב נתונים. אין התחברות. אל תפרסם את הכתובת מחוץ למשפחה.
