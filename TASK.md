Note: You're allowed and expected to **use AI**. Please document what and how you used it.

*Bonus Tasks* are optional for Juniors and mandatory for Seniors.


**Step 1: Code Understanding**

1. First, setup and install the project cockpit app on your machine using DDEV.
2. Click through the seeded dashboard to get an overview of the app.
3. Now, review the code, the following files will be the most important
    1. app/Services/WebsiteStatusService.php
    2. app/Dummy/DummyExternalDrupalSimulatorController.php
4. Looking at the frontend part of the application, answer the following question: What (major) code smells can you find regarding frontend implementation?
5. Then, continue with the task. Create a PR that addresses all requirements. Document the time you spent on the task.



**Step 2: Code Context & Conditions**

1. You will get some information that simulates example client requirements. This is your task.
2. The requirements assume another endpoint (Drupal websites). Therefore, we will have a dummy implementation of such an external website endpoint in the app, implemented at the following path: `app/Dummy/DummyExternalDrupalSimulatorController.php`
   The full dummy folder is your *"Drupal website"*. You will have to extend it to meet full requirements.
3. However, since it should technically live outside the app, you must treat it in isolation, i.e.
    1. The `app/Dummy` folder must be self-contained. No services, env, methods or files outside this folder are allowed to be used. You're still allowed to use Symfony/Laravel framework functions.
    2. Outside the app/Dummy folder all calls must go through absolute URLs when calling dummy routes, i.e.:
        1. GET https://assesment-project-cockpit.ddev.site/dummy/drupal/emails
        2. POST https://assesment-project-cockpit.ddev.site/dummy/drupal/emails/unsubscribe
4. You're allowed to change existing code in the app, if you can eliminate code smells, improve coding style or changes are necessary for meeting requirements.
5. If you make assumptions or design decisions you're unsure about, just add a comment.
6. Coding & comment language is English only.
7. Use meaningful git commit(s).




**Step 3: Kunden Anforderungen**

Im Folgenden gehen wir von dieser Architektur aus: *1 Project Cockpit* (diese App) ist angebunden an *N Drupal Websites* (Dummy).



1. Für erhöhte Sicherheit oder Autorisierungen nutzen wir im Projekt bereits einmal asymmetrische Verschlüsselung. Wir benötigen in der README eine **knappe** Beschreibung, wie die Verschlüsselung funktioniert inklusive Request/Response-Beispiel und ggf. Voraussetzungen.
   1. *Bonus: Nutze auch für die folgenden Tasks diese Art der Verschlüsselung, wo sinnvoll.* 
2. Wenn im Project Cockpit ein User aus dem Projekt entfernt wird (weder Manager noch Entwickler mehr), soll der User mit dieser E-Mail aus Drupal entfernt werden.
3. User mit folgenden E-Mail-Adressen sollen als LAKdev User erkannt werden (hardcoded im Modul *oder Bonus, wenn einstellbar*):
    1. @lakdev.de
    2. @lakdev.com
    3. @\*.lakdev.de
    4. @\*.lakdev.com
4. Folgende User sollen bei der Erkennung ausgenommen werden: [info@lakdev.de](mailto:info@lakdev.de) und [support@lakdev.de](mailto:support@lakdev.de)
    1. *Bonus, wenn das global einstellbar ist.*
5. *Bonus: Täglich soll ein Sync für alle Drupal Websites angestoßen werden, der alle User prüft.*
6. Im Project Cockpit bei Drupalseiten sieht man an geeigneter Stelle, welche LAKdev User alle in Drupal angelegt sind (+ Rolle).
7. Wichtig: Das Tool darf **nicht** in die andere Richtung funktionieren. Es darf also keine Adminberechtigungen erteilen oder User anlegen.
8. Schreibe 2-5 sinnvolle Tests für die neuen Project Cockpit Anforderungen, insbesondere Edge Cases. Dokumentiere wie man sie ausführt.
    1. *Bonus: Weitere Tests bis 100% Code Coverage der neuen Anforderungen.*
