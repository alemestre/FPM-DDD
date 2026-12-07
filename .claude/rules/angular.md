---
paths:
  - "apps/angular-shop/**/*.ts"
  - "apps/angular-shop/**/*.html"
---

# Angular

## Naming

- **Observables:** a variable, property or parameter holding an `Observable` (or a `Subject`) ends with `$`:
  `order$`, `request$`. So does a method returning a raw observable, such as `get$`.
- **Signals and resources:** no suffix, as the Angular team recommends. This covers `signal`, `computed`,
  `linkedSignal`, `toSignal`, `input`, `model`, `asReadonly()`, `resource` and `httpResource`: `isLoading`, `tableOptions`,
  `categoryResource`. Never use `$` or `$$` on a signal.
- In a template, give a `@let` a name other than the signal it reads (`@let options = tableOptions();`).
