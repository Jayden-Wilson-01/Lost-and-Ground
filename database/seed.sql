--
-- PostgreSQL database dump
--

\restrict HGaYmPg6ebufuy7xauRagdFl7UiIlja4WrgcQiQj4t8ViVLTKlSR88rZbdpNZac

-- Dumped from database version 18.6
-- Dumped by pg_dump version 18.6

-- Started on 2026-11-12 14:48:37

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- TOC entry 5085 (class 0 OID 16448)
-- Dependencies: 220
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.users (user_id, email, password_hash, first_name, last_name, role, created_at) FROM stdin;
1	admin@example.com	$argon2id$v=19$m=19456,t=2,p=1$ZmFrZXNhbHRmYWtl$ZmFrZWhhc2hmYWtlaGFzaGZha2VoYXNoZmFrZQ	Sam	Admin	admin	2026-09-01 10:00:00+01
2	alice@example.com	$argon2id$v=19$m=19456,t=2,p=1$ZmFrZXNhbHRmYWtl$ZmFrZWhhc2hmYWtlaGFzaGZha2VoYXNoZmFrZQ	Alice	Johnson	customer	2026-09-05 11:15:00+01
3	bob@example.com	$argon2id$v=19$m=19456,t=2,p=1$ZmFrZXNhbHRmYWtl$ZmFrZWhhc2hmYWtlaGFzaGZha2VoYXNoZmFrZQ	Bob	Smith	customer	2026-09-12 15:30:00+01
4	charlie@example.com	$argon2id$v=19$m=19456,t=2,p=1$ZmFrZXNhbHRmYWtl$ZmFrZWhhc2hmYWtlaGFzaGZha2VoYXNoZmFrZQ	Charlie	Brown	customer	2026-10-02 19:45:00+01
5	dana@example.com	$argon2id$v=19$m=19456,t=2,p=1$ZmFrZXNhbHRmYWtl$ZmFrZWhhc2hmYWtlaGFzaGZha2VoYXNoZmFrZQ	Dana	Williams	customer	2026-10-20 09:20:00+01
\.


--
-- TOC entry 5089 (class 0 OID 16481)
-- Dependencies: 224
-- Data for Name: baskets; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.baskets (basket_id, user_id, status, created_at) FROM stdin;
1	2	active	2026-11-10 12:00:00+00
2	3	active	2026-11-11 09:10:00+00
3	4	converted	2026-10-28 19:00:00+00
4	5	abandoned	2026-10-25 16:40:00+00
\.


--
-- TOC entry 5087 (class 0 OID 16467)
-- Dependencies: 222
-- Data for Name: products; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.products (product_id, name, description, price, stock, image_url, created_at) FROM stdin;
1	Coffee Scrub	Natural coffee body scrub with coconut oil, 200g jar.	9.99	150	https://example.com/images/coffee-scrub.jpg	2026-09-01 10:30:00+01
\.


--
-- TOC entry 5091 (class 0 OID 16498)
-- Dependencies: 226
-- Data for Name: basket_items; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.basket_items (basket_item_id, basket_id, product_id, quantity, added_at) FROM stdin;
1	1	1	2	2026-11-10 12:01:00+00
2	2	1	1	2026-11-11 09:12:00+00
3	3	1	2	2026-10-28 19:02:00+00
4	4	1	1	2026-10-25 16:42:00+00
\.


--
-- TOC entry 5093 (class 0 OID 16520)
-- Dependencies: 228
-- Data for Name: orders; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.orders (order_id, order_number, user_id, subtotal, shipping_cost, tax_amount, total, payment_provider, payment_reference, payment_status, paid_at, fulfilment_status, tracking_number, shipped_at, ship_name, ship_line1, ship_line2, ship_city, ship_postal_code, placed_at) FROM stdin;
1	ORD-0001	2	29.97	3.99	5.99	39.95	stripe	pi_3FakeStripe0001	paid	2026-10-20 15:35:00+01	delivered	RM123456789GB	2026-10-21 11:00:00+01	Alice Johnson	12 Rose Lane	\N	Montrose	DD10 8AB	2026-10-20 15:32:00+01
2	ORD-0002	3	9.99	3.99	2.00	15.98	paypal	PAYID-FAKE0002	paid	2026-11-05 09:20:00+00	shipped	RM987654321GB	2026-11-06 11:30:00+00	Bob Smith	Flat 3	45 High Street	Edinburgh	EH1 1AA	2026-11-05 09:17:00+00
3	ORD-0003	4	19.98	3.99	4.00	27.97	stripe	pi_3FakeStripe0003	paid	2026-11-11 18:05:00+00	unfulfilled	\N	\N	Charlie Brown	7 Harbour Road	\N	Aberdeen	AB11 5XY	2026-11-11 18:02:00+00
4	ORD-0004	5	9.99	3.99	2.00	15.98	paypal	PAYID-FAKE0004	failed	\N	cancelled	\N	\N	Dana Williams	88 Castle Street	\N	Dundee	DD1 3DE	2026-10-26 20:10:00+00
5	ORD-0005	2	39.96	3.99	7.99	51.94	stripe	pi_3FakeStripe0005	refunded	2026-10-30 13:15:00+00	cancelled	\N	\N	Alice Johnson	12 Rose Lane	\N	Montrose	DD10 8AB	2026-10-30 13:12:00+00
\.


--
-- TOC entry 5095 (class 0 OID 16555)
-- Dependencies: 230
-- Data for Name: order_items; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.order_items (order_item_id, order_id, product_id, product_name, unit_price, quantity) FROM stdin;
1	1	1	Coffee Scrub	9.99	3
2	2	1	Coffee Scrub	9.99	1
3	3	1	Coffee Scrub	9.99	2
4	4	1	Coffee Scrub	9.99	1
5	5	1	Coffee Scrub	9.99	4
\.


--
-- TOC entry 5097 (class 0 OID 16577)
-- Dependencies: 232
-- Data for Name: password_reset_tokens; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.password_reset_tokens (token_id, user_id, token_hash, expires_at, used_at, created_at) FROM stdin;
1	2	24c04ca6da11587f3cb318283648b963df29c3edf757842cdc162aae1ed25cef	2026-11-12 15:10:41.935109+00	\N	2026-11-12 14:40:41.935109+00
2	3	9b5d9e1c0f907d8ccb1ff54de257646e2a563bc3a511a3256cb430217141fa87	2026-11-11 15:10:41.935109+00	2026-11-11 14:50:41.935109+00	2026-11-11 14:40:41.935109+00
3	4	441a8844d1445a884c48085dbd0cdba432771ee631132b22baf973028278407a	2026-11-10 14:40:41.935109+00	\N	2026-11-10 14:10:41.935109+00
\.


--
-- TOC entry 5103 (class 0 OID 0)
-- Dependencies: 225
-- Name: basket_items_basket_item_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.basket_items_basket_item_id_seq', 4, true);


--
-- TOC entry 5104 (class 0 OID 0)
-- Dependencies: 223
-- Name: baskets_basket_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.baskets_basket_id_seq', 4, true);


--
-- TOC entry 5105 (class 0 OID 0)
-- Dependencies: 229
-- Name: order_items_order_item_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.order_items_order_item_id_seq', 5, true);


--
-- TOC entry 5106 (class 0 OID 0)
-- Dependencies: 227
-- Name: orders_order_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.orders_order_id_seq', 5, true);


--
-- TOC entry 5107 (class 0 OID 0)
-- Dependencies: 231
-- Name: password_reset_tokens_token_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.password_reset_tokens_token_id_seq', 3, true);


--
-- TOC entry 5108 (class 0 OID 0)
-- Dependencies: 221
-- Name: products_product_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.products_product_id_seq', 1, true);


--
-- TOC entry 5109 (class 0 OID 0)
-- Dependencies: 219
-- Name: users_user_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.users_user_id_seq', 5, true);


-- Completed on 2026-11-12 14:48:37

--
-- PostgreSQL database dump complete
--

\unrestrict HGaYmPg6ebufuy7xauRagdFl7UiIlja4WrgcQiQj4t8ViVLTKlSR88rZbdpNZac

