# Client

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 22.3.1.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Environment variables

This project uses the [Vite environment variables convention](https://vite.dev/guide/env-and-mode.html) through `@ngx-env/builder`.

Create a local `.env` from the example:

```bash
cp .env.example .env
```

Only variables prefixed with `VITE_` are exposed to the application and must be accessed via `import.meta.env`:

```ts
const apiUrl = import.meta.env.VITE_API_URL;
```

The following `.env` files are loaded, from highest to lowest priority: `.env.[mode].local`, `.env.[mode]`, `.env.local`, `.env`, `.env.example`. Variables already defined in the system environment always take precedence.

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
