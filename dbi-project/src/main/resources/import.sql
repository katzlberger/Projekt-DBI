-- Seed data for the Flower Shop (dbi-project)
-- Executed by Hibernate on startup (dev / test) after schema creation.

-- Customers (guests, no accounts - reused by e-mail at checkout)
insert into flower_shop.customer (id, first_name, last_name, email) values (1, 'Anna', 'Huber', 'anna.huber@example.com');
insert into flower_shop.customer (id, first_name, last_name, email) values (2, 'Markus', 'Schneider', 'markus.schneider@example.com');

-- Addresses (delivery addresses of the customers)
insert into flower_shop.address (id, street, city, zip, customer_id) values (1, 'Musterweg 12', 'Leonding', '4032', 1);
insert into flower_shop.address (id, street, city, zip, customer_id) values (2, 'Beispielgasse 4', 'Linz', '4040', 2);

-- Products (abstract base with JOINED inheritance: flower / accessory / bouquet)
-- ids 1-3 are intentionally unused (the old Sonnenblume / Tulpe / Stiefmuetterchen were removed)
insert into flower_shop.product (id, name, price, active, version) values (4, 'Blumenvase', 19.90, true, 0);
insert into flower_shop.product (id, name, price, active, version) values (5, 'Birthday Bouquet', 45.00, true, 0);

insert into flower_shop.product (id, name, price, active, version) values (6, 'Red Rose', 3.50, true, 0);
insert into flower_shop.product (id, name, price, active, version) values (7, 'White Rose', 3.50, true, 0);
insert into flower_shop.product (id, name, price, active, version) values (8, 'Pink Peony', 5.90, true, 0);
insert into flower_shop.product (id, name, price, active, version) values (9, 'Coral Peony', 6.20, true, 0);
insert into flower_shop.product (id, name, price, active, version) values (10, 'Yellow Tulip', 2.40, true, 0);
insert into flower_shop.product (id, name, price, active, version) values (11, 'Pink Tulip', 2.40, true, 0);
insert into flower_shop.product (id, name, price, active, version) values (12, 'White Lily', 4.80, true, 0);
insert into flower_shop.product (id, name, price, active, version) values (13, 'Orange Lily', 4.80, true, 0);
insert into flower_shop.product (id, name, price, active, version) values (14, 'Purple Sweet Pea', 1.90, true, 0);
insert into flower_shop.product (id, name, price, active, version) values (15, 'Pink Sweet Pea', 1.90, true, 0);
insert into flower_shop.product (id, name, price, active, version) values (16, 'Baby''s Breath', 1.50, true, 0);
insert into flower_shop.product (id, name, price, active, version) values (17, 'Feverfew', 1.20, true, 0);

-- Extra accessories
insert into flower_shop.product (id, name, price, active, version) values (18, 'Ceramic Vase', 24.90, true, 0);
insert into flower_shop.product (id, name, price, active, version) values (19, 'Tall Glass Vase', 29.90, true, 0);
insert into flower_shop.product (id, name, price, active, version) values (20, 'Mini Bud Vase', 8.90, true, 0);
insert into flower_shop.product (id, name, price, active, version) values (21, 'Silk Ribbon Lavender', 3.50, true, 0);
insert into flower_shop.product (id, name, price, active, version) values (22, 'Satin Ribbon White', 2.50, true, 0);
insert into flower_shop.product (id, name, price, active, version) values (23, 'Jute Ribbon Natural', 2.90, true, 0);
insert into flower_shop.product (id, name, price, active, version) values (24, 'Velvet Ribbon Blush', 4.20, true, 0);

-- More bouquet templates
insert into flower_shop.product (id, name, price, active, version) values (25, 'Romantic Garden', 39.20, true, 0);
insert into flower_shop.product (id, name, price, active, version) values (26, 'Spring Meadow', 30.60, true, 0);
insert into flower_shop.product (id, name, price, active, version) values (27, 'Sunset Glow', 52.70, true, 0);
insert into flower_shop.product (id, name, price, active, version) values (28, 'Pure White', 37.70, true, 0);
insert into flower_shop.product (id, name, price, active, version) values (29, 'Lavender Dreams', 30.90, true, 0);
insert into flower_shop.product (id, name, price, active, version) values (30, 'Little Sunshine', 12.60, true, 0);

-- Flowers (specialization of product, stock of stems)
insert into flower_shop.flower (id, color, stock) values (6, 'RED', 60);
insert into flower_shop.flower (id, color, stock) values (7, 'WHITE', 40);
insert into flower_shop.flower (id, color, stock) values (8, 'PINK', 25);
insert into flower_shop.flower (id, color, stock) values (9, 'ORANGE', 4);
insert into flower_shop.flower (id, color, stock) values (10, 'YELLOW', 80);
insert into flower_shop.flower (id, color, stock) values (11, 'PINK', 70);
insert into flower_shop.flower (id, color, stock) values (12, 'WHITE', 30);
insert into flower_shop.flower (id, color, stock) values (13, 'ORANGE', 30);
insert into flower_shop.flower (id, color, stock) values (14, 'PURPLE', 50);
insert into flower_shop.flower (id, color, stock) values (15, 'PINK', 50);
insert into flower_shop.flower (id, color, stock) values (16, 'WHITE', 100);
insert into flower_shop.flower (id, color, stock) values (17, 'WHITE', 100);

-- Accessories (specialization of product, no stock)
insert into flower_shop.accessory (id, type) values (4, 'VASE');
insert into flower_shop.accessory (id, type) values (18, 'VASE');
insert into flower_shop.accessory (id, type) values (19, 'VASE');
insert into flower_shop.accessory (id, type) values (20, 'VASE');
insert into flower_shop.accessory (id, type) values (21, 'RIBBON');
insert into flower_shop.accessory (id, type) values (22, 'RIBBON');
insert into flower_shop.accessory (id, type) values (23, 'RIBBON');
insert into flower_shop.accessory (id, type) values (24, 'RIBBON');

-- Bouquets (specialization of product, template flag) with bouquet items (composite key)
-- Birthday Bouquet: 5 Red Rose + 2 Pink Peony + 2 White Lily + 1 Purple Sweet Pea + 2 Baby's Breath + 1 Feverfew = 45.00
insert into flower_shop.bouquet (id, template) values (5, true);
insert into flower_shop.bouquet_item (bouquet_id, flower_id, quantity) values (5, 6, 5);
insert into flower_shop.bouquet_item (bouquet_id, flower_id, quantity) values (5, 8, 2);
insert into flower_shop.bouquet_item (bouquet_id, flower_id, quantity) values (5, 12, 2);
insert into flower_shop.bouquet_item (bouquet_id, flower_id, quantity) values (5, 14, 1);
insert into flower_shop.bouquet_item (bouquet_id, flower_id, quantity) values (5, 16, 2);
insert into flower_shop.bouquet_item (bouquet_id, flower_id, quantity) values (5, 17, 1);

-- Romantic Garden: 5 Baby's Breath + 3 Pink Peony + 2 Red Rose + 2 White Rose = 39.20
insert into flower_shop.bouquet (id, template) values (25, true);
insert into flower_shop.bouquet_item (bouquet_id, flower_id, quantity) values (25, 16, 5);
insert into flower_shop.bouquet_item (bouquet_id, flower_id, quantity) values (25, 8, 3);
insert into flower_shop.bouquet_item (bouquet_id, flower_id, quantity) values (25, 6, 2);
insert into flower_shop.bouquet_item (bouquet_id, flower_id, quantity) values (25, 7, 2);
-- Spring Meadow: 6 Yellow Tulip + 4 Pink Tulip + 3 Feverfew + 2 Baby's Breath = 30.60
insert into flower_shop.bouquet (id, template) values (26, true);
insert into flower_shop.bouquet_item (bouquet_id, flower_id, quantity) values (26, 10, 6);
insert into flower_shop.bouquet_item (bouquet_id, flower_id, quantity) values (26, 11, 4);
insert into flower_shop.bouquet_item (bouquet_id, flower_id, quantity) values (26, 17, 3);
insert into flower_shop.bouquet_item (bouquet_id, flower_id, quantity) values (26, 16, 2);
-- Sunset Glow: 4 Coral Peony + 3 Orange Lily + 3 Red Rose + 2 Baby's Breath = 52.70
insert into flower_shop.bouquet (id, template) values (27, true);
insert into flower_shop.bouquet_item (bouquet_id, flower_id, quantity) values (27, 9, 4);
insert into flower_shop.bouquet_item (bouquet_id, flower_id, quantity) values (27, 13, 3);
insert into flower_shop.bouquet_item (bouquet_id, flower_id, quantity) values (27, 6, 3);
insert into flower_shop.bouquet_item (bouquet_id, flower_id, quantity) values (27, 16, 2);
-- Pure White: 4 White Rose + 3 White Lily + 4 Feverfew + 3 Baby's Breath = 37.70
insert into flower_shop.bouquet (id, template) values (28, true);
insert into flower_shop.bouquet_item (bouquet_id, flower_id, quantity) values (28, 7, 4);
insert into flower_shop.bouquet_item (bouquet_id, flower_id, quantity) values (28, 12, 3);
insert into flower_shop.bouquet_item (bouquet_id, flower_id, quantity) values (28, 17, 4);
insert into flower_shop.bouquet_item (bouquet_id, flower_id, quantity) values (28, 16, 3);
-- Lavender Dreams: 5 Purple Sweet Pea + 4 Pink Sweet Pea + 3 Pink Tulip + 3 Feverfew + 2 Baby's Breath = 30.90
insert into flower_shop.bouquet (id, template) values (29, true);
insert into flower_shop.bouquet_item (bouquet_id, flower_id, quantity) values (29, 14, 5);
insert into flower_shop.bouquet_item (bouquet_id, flower_id, quantity) values (29, 15, 4);
insert into flower_shop.bouquet_item (bouquet_id, flower_id, quantity) values (29, 11, 3);
insert into flower_shop.bouquet_item (bouquet_id, flower_id, quantity) values (29, 17, 3);
insert into flower_shop.bouquet_item (bouquet_id, flower_id, quantity) values (29, 16, 2);
-- Little Sunshine: 3 Yellow Tulip + 2 Feverfew + 2 Baby's Breath = 12.60
insert into flower_shop.bouquet (id, template) values (30, true);
insert into flower_shop.bouquet_item (bouquet_id, flower_id, quantity) values (30, 10, 3);
insert into flower_shop.bouquet_item (bouquet_id, flower_id, quantity) values (30, 17, 2);
insert into flower_shop.bouquet_item (bouquet_id, flower_id, quantity) values (30, 16, 2);

-- Orders with lines and payments
-- order 1: 2 x Yellow Tulip (2 x 2.40 = 4.80)
insert into flower_shop.payment (id, amount, status, paid_at, dtype, card_holder, last4digits, amount_given, change_returned) values (1, 4.80, 'PENDING', null, 'CASH', null, null, null, null);
insert into flower_shop.payment (id, amount, status, paid_at, dtype, card_holder, last4digits, amount_given, change_returned) values (2, 45.00, 'PAID', '2026-11-28 15:00:00', 'CARD', 'Erika Mustermann', '1234', null, null);

insert into flower_shop.orders (id, order_date, status, fulfillment_type, delivery_date, customer_id, delivery_address_id, payment_id) values (1, '2026-11-30 10:15:00', 'NEW', 'PICKUP', '2026-12-04', 1, null, 1);
insert into flower_shop.orders (id, order_date, status, fulfillment_type, delivery_date, customer_id, delivery_address_id, payment_id) values (2, '2026-11-28 14:30:00', 'PAID', 'DELIVERY', '2026-12-06', 2, 2, 2);

insert into flower_shop.order_line (id, order_id, product_id, quantity, unit_price) values (1, 1, 10, 2, 2.40);
insert into flower_shop.order_line (id, order_id, product_id, quantity, unit_price) values (2, 2, 5, 1, 45.00);

-- Reset sequences so that runtime-generated ids do not collide with the seed data
alter sequence flower_shop.customer_seq restart with 3;
alter sequence flower_shop.address_seq restart with 3;
alter sequence flower_shop.product_seq restart with 31;
alter sequence flower_shop.orders_seq restart with 3;
alter sequence flower_shop.order_line_seq restart with 3;
alter sequence flower_shop.payment_seq restart with 3;