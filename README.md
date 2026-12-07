# WideEyes

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 21.2.21.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.

## Firebase setup for WideEyes

The app uses the Firebase Web SDK with Email/Password Authentication and the default Cloud Firestore database in `wide-eyes-82d75`. Before running the app against that project:

1. In Firebase Console → Authentication → Sign-in method, enable Email/Password. In Authentication settings, add `localhost` under Authorized domains for local testing.
2. In Firebase Console → Firestore → Rules, replace the starting rules with [firestore.rules](firestore.rules) and click **Publish**. With Firebase CLI access to the project, you can also run `firebase deploy --only firestore:rules --project wide-eyes-82d75`.
3. Run `npm ci` and `npm start`, open `http://localhost:4200`, and register a demo account. New accounts start with empty lists.

### CRUD demo

Use Expenses to add an expense, reload and read it back, edit the amount, then delete it and reload again. Check that the dashboard updates and that a second account has its own empty list. The shared Firestore service uses `addDoc` for create, `onSnapshot` for read, `updateDoc` for update, and `deleteDoc` for delete. The SDK supplies these operations for both transaction screens and savings goals.

Use Settings → Delete account to test account removal. Confirm your password. WideEyes removes the profile, preferences, expenses, income, and goals associated with the account before deleting its Firebase Authentication account. For a meaningful check, create a few sample records first and confirm in the console that both the Auth user and its Firestore records are gone.
