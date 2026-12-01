# Flower Shop – Angular frontend

Angular 19 (standalone components, signals). Talks to the Quarkus backend through the dev proxy.

## Run

    npm install
    npm start          # http://localhost:4200  (/api is proxied to http://localhost:8080)

Start the backend first (`mvn quarkus:dev`, Docker running).

## Where things are

    src/app/core/api.service.ts      every backend URL in one place
    src/app/core/models.ts           mirrors the backend DTOs
    src/app/core/cart.service.ts     the shopping cart (in memory)
    src/app/features/builder/        the bouquet builder (main feature)
    src/app/features/extras/         accessories and single flowers
    src/app/features/checkout/       guest checkout
    src/app/features/purchases/      "My orders" by e-mail
    src/app/features/admin/          shop view: book cash, mark ready/completed

## Assumed backend URLs (check them)

The product list URLs were guessed, because the ProductResource was not shared:

    GET /api/products/flowers?availableOnly=false
    GET /api/products?type=ACCESSORY&active=true
    GET /api/products/bouquets

Fix them in `api.service.ts` if they differ. The other URLs come from the tested resources.

## Builder rules to decide

In `builder.component.ts`: `MIN_STEMS = 3`, `MAX_STEMS = 50`, `LOW_STOCK = 5`.
These are UI rules only. The backend only requires at least one flower.
