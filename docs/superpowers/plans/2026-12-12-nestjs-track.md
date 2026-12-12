# NestJS Track Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

> **Outcome (2026-12-12): shipped as a Frameworks & Libraries module, not a track.** After the lessons were written,
> NestJS moved into `content/frameworks/nestjs/` as the fourth module (`id: nestjs`, title "NestJS") of the
> Frameworks & Libraries track, with the 4 planned modules flattened into its 9 groups (Getting Started, Dependency
> Injection, Pipeline Pieces, Input & Errors, Configuration & Data, Auth, Testing, Integrations, Production). Slugs
> took a `nest-` prefix like Angular's `ng-` and Vue's `vue-` (`guards` → `nest-guards`), and links read
> `#/frameworks/nest-<slug>`. The Task 1 wiring was reverted: no `nestjs` colour tokens, icon or accent entry, and no
> change to `needsFlowOnEveryStep` (Frameworks already needs a `<Flow>` on every step). The same change made lesson
> groups collapsible in the sidebar and on the track page. Read the rest of this plan as the original design: where
> it says `content/nestjs/<module>/<slug>.mdx`, `#/nestjs/<slug>`, `order: 8` or the olive colour, see above.

**Goal:** Add an eighth track, **NestJS** (`content/nestjs/`, `order: 8`, after Testing). It covers the NestJS
fundamentals in 4 modules and 30 lessons, from the CLI and dependency injection through the request pipeline, data and
auth, to testing, integrations and production. The running example is the Backend track's Express + `pg` shop API
(products, orders, users), rebuilt in NestJS 11, so a learner can compare each piece with the Express version. The
track is wired like `typescript`: a colour, an icon, and a `<Flow>` on every step.

**Out of scope:** editing existing Backend, TypeScript or Testing lessons. They are linked, not changed. No changes to
`Flow`, the reader, the content index or components beyond the wiring in Task 1. No new highlight languages (a
Dockerfile renders as plain text). No GraphQL, Prisma/Drizzle lessons, CQRS module, monorepo mode or Nest devtools:
each gets at most one sentence. No claims about NestJS versions after 11 or release dates beyond the facts sheet.

**Tech stack:** MDX lessons with one `<Flow>` per step (`src/diagram/flow/Flow.tsx`), `_track.yaml` with module
`groups`, `src/content-index/lesson-limits.ts`, design tokens, `lucide-react` icons.

## Decisions

- **Track id `nestjs`, colour key `nestjs`, `order: 8`.** The existing orders are 1-7 (Testing is 7). The caller set
  these.
- **Modules `nest-core`, `request-pipeline`, `data-auth`, `testing-production`** (8 + 8 + 5 + 9 = 30 lessons). This
  is the size of the TypeScript track. The modules follow the order in which a Nest app is built: structure, then the
  request path, then data, then shipping.
- **Running example: the Backend shop API rebuilt in Nest.** The same tables, routes and money in cents are used, so
  each lesson can show "the Express way" in one sentence and link it. Facts are fixed in the shared reference below.
- **Database: TypeORM (`@nestjs/typeorm`), with a raw-`pg` custom provider first.** TypeORM is the first-party Nest
  integration and the database chapter of the Nest docs. It uses Nest's own DI idioms (`forRootAsync`, `forFeature`,
  `@InjectRepository`), so it teaches Nest, not just an ORM. `custom-providers` first wraps the Backend track's
  `pg` Pool in a `PG_POOL` provider, which bridges from the Express lessons. Prisma gets one sentence in
  `typeorm-entities` (see Open questions).
- **Tests use Jest.** `nest new` scaffolds Jest and `*.spec.ts`, so learners see what the CLI gives them.
  `unit-testing` explains in one step why Vitest needs SWC (`unplugin-swc`): esbuild does not emit decorator
  metadata. The Testing track's Vitest lessons are linked.
- **Auth uses a hand-written `AuthGuard` with `@nestjs/jwt`,** the way the Nest docs do it. Passport is the
  alternative, and it gets one step. This keeps guards, metadata and `@Public()` visible instead of hidden in a
  strategy.
- **"Fundamentals" includes 5 integration lessons** (OpenAPI, caching, events/schedule/queues, WebSockets,
  microservices) and 2 production lessons (security, production-ready). Each is a first-party `@nestjs/*` package
  that most Nest apps meet. GraphQL is left out: it is a second API style, not a fundamental.
- **Colour: olive-lime, not Nest red.** Light `--track-nestjs: #6f8a1f`, `--track-text-nestjs: #546a14` (about
  5.4:1 on `--card` `#f8f0e6`). Dark `#bfd35e` for both (about 9.5:1 on the dark `--card` `#26231e`). The hue is
  about 75°. It sits in the widest free gap (TypeScript ochre at 43°, Generic CS green at 111°). Nest red (about 350°)
  would sit between Testing raspberry (332°) and Frontend orange (19°). In dark mode it would be nearly
  indistinguishable from Testing's `#e48ab3`. The contrast test proves the numbers (see Open questions).
- **Icon: `cat`** (lucide `Cat`, confirmed exported in `node_modules/lucide-react`). The Nest logo is a cat, and no
  track uses this icon.
- **Slugs are unique within the track.** `request-lifecycle` also exists in System Design. That is allowed (keys are
  `track/slug`), and it is the Nest docs' term. All 30 slugs below collide with nothing in `content/nestjs/`.
- **Levels:** 5 beginner (the first five lessons of `nest-core`), 5 advanced (`scopes-lifecycle`, `dynamic-modules`,
  `custom-decorators`, `relations-transactions`, `microservices`), 20 intermediate.
- **Overlap rule.** The Backend track already teaches DI, middleware chains, validation, JWT internals, password
  hashing, caching, jobs, transactions and testing with Express. Each NestJS lesson that touches one of these links it
  in one sentence and teaches **the Nest way**. It never re-teaches the concept. Writers read the overlap headings
  below first.
- **No code compilation by writers.** The repo has no `@nestjs/*` packages, and agents do not install any. Code
  follows the facts sheet exactly, and the reviewer checks every API name against it.
- **`src/lesson/progress.ts` needs no change.** No lesson moves between tracks.
- **CLAUDE.md wording changes in Task 1 only after the user confirms** (see Open questions), as in the Testing and
  TypeScript plans.

## Open questions

1. **CLAUDE.md edit.** The orchestrator asks the user to confirm before Task 1 edits `CLAUDE.md`: line 4 ("Seven
   tracks" → "Eight tracks", add NestJS), the Flow-on-every-step rule, and the running-examples line ("NestJS
   rebuilds the Backend shop API"). The caller asked for the running-example note. If the user says no, skip that
   file and do everything else.
2. **ORM: TypeORM or Prisma?** The plan uses TypeORM (reason above). If the user prefers Prisma, only
   `typeorm-entities`, `relations-transactions`, the `getRepositoryToken` lines in `unit-testing`, and the Terminus
   indicator in `production-ready` change. Default: TypeORM.
3. **Colour: olive (default) or Nest red?** If the user wants brand red, use light `#c0283f` / text `#a3243c` and dark
   `#f0849a`. Both pass 4.5:1, but in dark mode they sit next to Testing's pink. Default: olive.

## Shared reference for all writers

### The shop API in Nest (use these facts; introduce any other figure in the lesson's own prose)

- Products: **Mug** (id 1, 800 cents), **Cap** (id 2, 1200), **Tote** (id 3, 2000). Money is always integer
  **cents**. Quantity per order line: whole number **1-10**. For out-of-stock cases, the Mug has `stock: 1` (as in
  the Backend lesson "Two checkouts, one Mug").
- Tables (from the Backend track): `products (id, name, price_cents, stock)`, `users (id, email, password_hash,
  role)`, `orders (id, user_id, status, total_cents, created_at)`, `order_items (order_id, product_id, qty,
  price_cents)`.
- Entities and types: `Product { id; name; priceCents; stock }`, `User { id; email; passwordHash; role }`,
  `Order { id; user; status; totalCents; items; createdAt }`, `OrderItem { order; product; qty; priceCents }`.
  `type Role = 'customer' | 'admin'`. `type OrderStatus = 'pending' | 'paid' | 'shipped' | 'delivered' |
  'cancelled'`. The Backend `joins` lesson used `'new'`; this track uses `'pending'`, as `docs/authoring.md` says.
- Users: **ana@shop.test** (id 1, customer), **admin@shop.test** (id 2, admin). Order **42** belongs to Ana: 2 Mugs +
  1 Cap = 2 × 800 + 1200 = **2800** cents.
- Routes: `GET /products`, `GET /products/:id`, `POST /products` (admin), `PATCH /products/:id` (admin),
  `POST /auth/login`, `POST /orders` (201, signed in), `GET /orders/:id` (owner or admin),
  `PATCH /orders/:id/status` (admin).
- Modules: `AppModule` imports `ConfigModule`, `DatabaseModule`, `ProductsModule`, `OrdersModule`, `UsersModule`,
  `AuthModule`; later `CacheModule`, `EventEmitterModule`, `BullModule` (queue `email`), `NotificationsGateway`.
- Classes: `ProductsController`, `ProductsService`, `OrdersController`, `OrdersService`, `UsersService`,
  `AuthService`, `AuthGuard`, `RolesGuard`, `CreateOrderDto { items: OrderItemDto[] }`,
  `OrderItemDto { productId: number; qty: number }`, `CreateProductDto { name; priceCents; stock }`,
  `UpdateProductDto`, `LoginDto { email; password }`. Domain error: `OutOfStockError` (thrown by `OrdersService`,
  mapped to 409). Tokens: `PG_POOL`, `PAYMENTS` (a `Payments` interface; `StripePayments`, `FakePayments`).
  Decorators: `@Public()`, `@Roles(['admin'])`, `@CurrentUser()`.
- JWT payload: `{ sub: number; email: string; role: Role }`, `expiresIn: '15m'`.
- Error bodies (Nest's default shape): `{ "statusCode": 404, "message": "Product 9 not found", "error": "Not Found" }`.
  ValidationPipe: `{ "statusCode": 400, "message": ["items.0.qty must not be greater than 10"], "error": "Bad Request" }`.

### Nest facts (state APIs exactly like this; leave out anything not listed, or say "see docs.nestjs.com")

| Topic | Facts to use |
|---|---|
| Version and runtime | Target **NestJS 11** (released January 2025). Express 5 is the default platform (`@nestjs/platform-express`); Fastify via `@nestjs/platform-fastify`. Nest 11 needs Node 20 or newer. Mention the version only in `why-nestjs` and `cli-project`, and add "check docs.nestjs.com for the current major". |
| CLI | `npm i -g @nestjs/cli`; `nest new shop-api --strict`; `nest generate module products` (`nest g mo`), `nest g controller`, `nest g service`, `nest g resource orders` (module, controller, service, DTOs, entity; asks REST/GraphQL/microservice and whether to add CRUD); `--no-spec`; `npm run start:dev` (`nest start --watch`), `nest build` → `dist/`, `node dist/main`. `nest-cli.json` holds `compilerOptions.plugins` (for example `@nestjs/swagger`). SWC builder: `nest start -b swc`. |
| Decorators | Nest uses TypeScript's legacy decorators: `experimentalDecorators` and `emitDecoratorMetadata` in `tsconfig.json`, plus `reflect-metadata`. Constructor parameter types are recorded as `design:paramtypes`. An `import type` of an injected class erases it, and the dependency becomes `undefined`/unresolvable. Link `#/typescript/classes-structural` and `#/typescript/typescript-today`. |
| Bootstrap | `const app = await NestFactory.create(AppModule); await app.listen(process.env.PORT ?? 3000);` `NestFactory.create<NestExpressApplication>(…)` for Express-specific calls (`app.set('trust proxy', 1)`). |
| Modules | `@Module({ imports, controllers, providers, exports })`. Providers are private to the module until exported. Importing a module gives you its exports. Providers are singletons shared by every importer. `@Global()` modules (for example `ConfigModule.forRoot({ isGlobal: true })`). Re-export a module by listing it in `exports`. Circular imports: `forwardRef(() => UsersModule)` on both sides. Missing provider error begins `Nest can't resolve dependencies of the OrdersService (?)` (paraphrase the rest). |
| Controllers | `@Controller('products')`; `@Get()`, `@Get(':id')`, `@Post()`, `@Put()`, `@Patch()`, `@Delete()`; `@Param('id')`, `@Query('page')`, `@Body()`, `@Headers('authorization')`, `@Req()`; default status 200, POST 201; `@HttpCode(204)`, `@Header('Cache-Control', 'no-store')`, `@Redirect(url, 301)`; return values (also Promises and Observables) are serialised to JSON. `@Res()` switches to library-specific mode (you must send the response); `@Res({ passthrough: true })` keeps Nest's handling. Routes match in declaration order. Express 5 wildcards must be named: `*splat`; `{*splat}` also matches the root. Versioning: `app.enableVersioning({ type: VersioningType.URI })`, `@Version('2')` → `/v2/products`. |
| Providers | `@Injectable()`; constructor injection `constructor(private readonly products: ProductsService) {}`; `@Optional()`; property injection `@Inject(TOKEN) private readonly x` (prefer constructors); `ModuleRef` named only. |
| Custom providers | `{ provide: ProductsService, useClass: ProductsService }` is what `providers: [ProductsService]` means; `useValue`, `useClass`, `useFactory` + `inject: [ConfigService]` (may be `async`; Nest awaits it before the app starts), `useExisting` (alias). Tokens: class, string or `Symbol('PAYMENTS')`; `@Inject(PAYMENTS) private readonly payments: Payments`. Interfaces cannot be tokens (erased at runtime). |
| Scopes and lifecycle | `Scope.DEFAULT` (singleton), `Scope.REQUEST`, `Scope.TRANSIENT`: `@Injectable({ scope: Scope.REQUEST })`; `@Inject(REQUEST)` from `@nestjs/core`. Request scope bubbles up: everything that depends on a request-scoped provider becomes request-scoped (one new instance per request, a performance cost). Hooks: `onModuleInit`, `onApplicationBootstrap`; on shutdown `onModuleDestroy`, `beforeApplicationShutdown(signal)`, `onApplicationShutdown(signal)`. Shutdown hooks need `app.enableShutdownHooks()`. Node's `AsyncLocalStorage` is the request-context alternative. |
| Dynamic modules | `static forRoot(options): DynamicModule` returns `{ module, providers, exports, global? }`. Conventions: `register` (configured per import), `forRoot` (once, app-wide), `forFeature` (per feature, uses forRoot's setup); `*Async` variants take `imports`, `inject`, `useFactory`. `ConfigurableModuleBuilder<PaymentsOptions>().setClassMethodName('forRoot').build()` → `{ ConfigurableModuleClass, MODULE_OPTIONS_TOKEN }`; `class PaymentsModule extends ConfigurableModuleClass {}` gets `forRoot` and `forRootAsync`. |
| Pipeline order | Incoming request → middleware (global `app.use`, then module-bound) → guards (global → controller → route) → interceptors, before (global → controller → route) → pipes (global → controller → route → parameter) → handler → interceptors, after (route → controller → global) → exception filters (route → controller → global; the first that catches wins) → response. Global binding: `app.useGlobalGuards/Interceptors/Pipes/Filters(new …)` (no DI) or providers `APP_GUARD`, `APP_INTERCEPTOR`, `APP_PIPE`, `APP_FILTER` from `@nestjs/core` (with DI). |
| ExecutionContext | `context.getClass()`, `context.getHandler()`, `context.getType()` (`'http'`, `'ws'`, `'rpc'`), `context.switchToHttp().getRequest()` / `.getResponse()`; `ArgumentsHost` is its base (`host.switchToHttp()`). |
| Middleware | `class RequestIdMiddleware implements NestMiddleware { use(req, res, next) }`; functional middleware is a plain `(req, res, next) => …`. `export class AppModule implements NestModule { configure(consumer: MiddlewareConsumer) { consumer.apply(RequestIdMiddleware).exclude('health').forRoutes(OrdersController); } }`; `forRoutes({ path: 'orders', method: RequestMethod.POST })`. Class middleware can inject providers; middleware has no `ExecutionContext` (it does not know the handler). Express middleware from npm works with `app.use`. |
| Guards and Reflector | `class ApiKeyGuard implements CanActivate { canActivate(context: ExecutionContext): boolean \| Promise<boolean> \| Observable<boolean> }`; `false` → 403 `ForbiddenException`; throw `UnauthorizedException` for 401. `@UseGuards(ApiKeyGuard)` on a class or method. Metadata: `export const Roles = Reflector.createDecorator<Role[]>();` used as `@Roles(['admin'])`, read with `this.reflector.get(Roles, context.getHandler())`; or `SetMetadata(IS_PUBLIC_KEY, true)` read with `this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [context.getHandler(), context.getClass()])`; `getAllAndMerge` merges class and handler values. Several `APP_GUARD` providers run in the order they are registered. |
| Interceptors and RxJS | `class TimingInterceptor implements NestInterceptor { intercept(context: ExecutionContext, next: CallHandler): Observable<any> }`; `next.handle()` returns an Observable of the handler's result; operators from `rxjs`/`rxjs/operators`: `tap`, `map`, `catchError`, `timeout`; `throwError(() => new RequestTimeoutException())` on `TimeoutError`; returning `of(value)` without calling `next.handle()` skips the handler. `@UseInterceptors(ClassSerializerInterceptor)` with class-transformer `@Exclude()` / `@Expose()`; it only transforms **class instances**, not plain objects. |
| Pipes | Built-ins: `ValidationPipe`, `ParseIntPipe`, `ParseFloatPipe`, `ParseBoolPipe`, `ParseArrayPipe`, `ParseUUIDPipe`, `ParseEnumPipe`, `DefaultValuePipe`, `ParseFilePipe`. `@Param('id', ParseIntPipe) id: number`; `GET /products/abc` → 400 `"Validation failed (numeric string is expected)"`. `new ParseIntPipe({ errorHttpStatusCode: HttpStatus.NOT_ACCEPTABLE })`. `@Query('page', new DefaultValuePipe(1), ParseIntPipe)` (pipes run left to right). Custom: `class ParseSortPipe implements PipeTransform { transform(value: unknown, metadata: ArgumentMetadata) }`; throw `BadRequestException`. A schema pipe: `new ZodValidationPipe(createOrderSchema)` with `@UsePipes(...)` (a class you write, as in the Nest docs; link `#/typescript/runtime-validation`). |
| Validation | `class-validator` + `class-transformer`. `@IsInt()`, `@Min(1)`, `@Max(10)`, `@IsString()`, `@IsEmail()`, `@IsOptional()`, `@IsIn(['customer', 'admin'])`, `@IsArray()`, `@ArrayMinSize(1)`, `@ValidateNested({ each: true })` + `@Type(() => OrderItemDto)`. `app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }))`. `whitelist` strips unknown fields; `forbidNonWhitelisted` rejects them with 400 (`"property isAdmin should not exist"`); `transform` turns the body into a DTO instance and converts `@Param`/`@Query` primitives; `transformOptions: { enableImplicitConversion: true }`. DTOs are classes because interfaces do not exist at runtime. Mapped types: `PartialType`, `PickType`, `OmitType`, `IntersectionType` from `@nestjs/mapped-types` (or from `@nestjs/swagger` when OpenAPI is used). |
| Exceptions and filters | `HttpException(response, status, { cause })`; built-ins `BadRequestException`, `UnauthorizedException`, `ForbiddenException`, `NotFoundException`, `ConflictException`, `RequestTimeoutException`, `InternalServerErrorException`, and more. Default body `{ statusCode, message, error }`; an unknown error → 500 `{ "statusCode": 500, "message": "Internal server error" }` (no stack). `@Catch(OutOfStockError) class OutOfStockFilter implements ExceptionFilter { catch(exception, host: ArgumentsHost) }`; `@Catch()` with no argument catches everything; `@UseFilters(...)`, `APP_FILTER`; `HttpAdapterHost` for platform-agnostic replies. |
| Custom decorators | `export const CurrentUser = createParamDecorator((data: keyof JwtUser \| undefined, ctx: ExecutionContext) => { const user = ctx.switchToHttp().getRequest().user; return data ? user?.[data] : user; });` Pipes on a custom param need `validateCustomDecorators: true`. `applyDecorators(Roles(['admin']), UseGuards(AuthGuard, RolesGuard), ApiBearerAuth())`. |
| Config | `@nestjs/config`: `ConfigModule.forRoot({ isGlobal: true, cache: true, envFilePath: ['.env.local', '.env'], load: [databaseConfig], validate })` or `validationSchema` (Joi). Runtime environment variables win over `.env`. `configService.get<string>('DATABASE_URL')`, `getOrThrow('JWT_SECRET')`. `export const databaseConfig = registerAs('database', () => ({ url: process.env.DATABASE_URL }))`; `@Inject(databaseConfig.KEY) db: ConfigType<typeof databaseConfig>`. |
| TypeORM | `@nestjs/typeorm` + `typeorm` + `pg`. `TypeOrmModule.forRootAsync({ inject: [ConfigService], useFactory: (c: ConfigService) => ({ type: 'postgres', url: c.getOrThrow('DATABASE_URL'), autoLoadEntities: true, synchronize: false }) })`. `TypeOrmModule.forFeature([Product])`; `@InjectRepository(Product) private readonly products: Repository<Product>`. `@Entity('products')`, `@PrimaryGeneratedColumn()`, `@Column({ name: 'price_cents', type: 'int' }) priceCents: number`, `@CreateDateColumn({ name: 'created_at' })`, `@ManyToOne(() => User)`, `@JoinColumn({ name: 'user_id' })`, `@OneToMany(() => OrderItem, (item) => item.order, { cascade: true })`. Methods: `find`, `findOne`, `findOneBy({ id })` (returns `null`), `save`, `update`, `delete`, `createQueryBuilder('p')`; `find({ where, relations: { items: { product: true } } })`. `dataSource.transaction(async (manager) => { … manager.getRepository(Product) … })`; `lock: { mode: 'pessimistic_write' }` (inside a transaction). Errors: `QueryFailedError` with `driverError.code` (`'23505'` unique violation). `bigint` and `numeric` columns come back as strings. Migrations: a `data-source.ts`, `npx typeorm-ts-node-commonjs migration:generate src/migrations/AddOrders -d src/data-source.ts`, `… migration:run -d src/data-source.ts`; `synchronize: true` never in production. Prisma: one sentence ("a schema file and a generated client, wrapped in a `PrismaService` provider"). |
| Auth | `@nestjs/jwt`: `JwtModule.registerAsync({ global: true, inject: [ConfigService], useFactory: (c: ConfigService) => ({ secret: c.getOrThrow('JWT_SECRET'), signOptions: { expiresIn: '15m' } }) })`; `jwtService.signAsync(payload)`, `jwtService.verifyAsync<JwtUser>(token)`. Guard reads `Authorization: Bearer <token>`, sets `request.user`. Passwords: `bcrypt` or `argon2` (link `#/backend/password-hashing`). Alternative: `@nestjs/passport` + `passport-jwt`, `class JwtStrategy extends PassportStrategy(Strategy)`, `@UseGuards(AuthGuard('jwt'))`. Policies: CASL (`@casl/ability`) named in one sentence. |
| Unit tests | `@nestjs/testing`: `const moduleRef = await Test.createTestingModule({ providers: [OrdersService, { provide: getRepositoryToken(Order), useValue: ordersRepo }] }).compile(); const service = moduleRef.get(OrdersService);` `.overrideProvider(PAYMENTS).useValue(fake)`, `.overrideGuard(AuthGuard).useValue({ canActivate: () => true })` (works for guards bound with `@UseGuards`; a guard registered as `APP_GUARD` is not replaced this way, so e2e tests log in for real), `.useMocker(...)`; `jest.fn()`, `mockResolvedValue`. `@golevelup/ts-jest` `createMock` named only. Vitest works with SWC via `unplugin-swc`. |
| E2E tests | `const app = moduleRef.createNestApplication(); configureApp(app); await app.init();` then `request(app.getHttpServer()).post('/orders').set('Authorization', 'Bearer ' + token).send(body).expect(201)`; `import request from 'supertest'`; `await app.close()` in `afterAll`. Files `test/*.e2e-spec.ts`, `npm run test:e2e`. |
| OpenAPI | `@nestjs/swagger`: `const config = new DocumentBuilder().setTitle('Shop API').addBearerAuth().build(); const documentFactory = () => SwaggerModule.createDocument(app, config); SwaggerModule.setup('docs', app, documentFactory);` (`/docs`, JSON at `/docs-json`). `@ApiProperty({ minimum: 1, maximum: 10 })`, `@ApiPropertyOptional()`, `@ApiTags('orders')`, `@ApiBearerAuth()`, `@ApiCreatedResponse({ type: OrderDto })`, `@ApiNotFoundResponse()`; the CLI plugin (`"plugins": ["@nestjs/swagger"]` in `nest-cli.json`) adds `@ApiProperty` from types and class-validator. |
| Cache | `@nestjs/cache-manager` + `cache-manager` (Keyv-based stores). `CacheModule.register({ isGlobal: true, ttl: 30_000 })`; **TTL is in milliseconds**. `CacheInterceptor` caches GET responses by URL; `@CacheKey('products:all')`, `@CacheTTL(60_000)`. `@Inject(CACHE_MANAGER) private readonly cache: Cache`; `await this.cache.get(key)`, `set(key, value, ttl)`, `del(key)`. Redis: name `@keyv/redis` only, no config code. |
| Events, schedule, queues | `@nestjs/event-emitter`: `EventEmitterModule.forRoot()`, inject `EventEmitter2`, `this.events.emit('order.paid', new OrderPaidEvent(42))`, `@OnEvent('order.paid')`. `@nestjs/schedule`: `ScheduleModule.forRoot()`, `@Cron('0 3 * * *')`, `@Interval(10_000)`. `@nestjs/bullmq` + `bullmq`: `BullModule.forRoot({ connection: { host: 'localhost', port: 6379 } })`, `BullModule.registerQueue({ name: 'email' })`, `@InjectQueue('email') private readonly emailQueue: Queue`, `await this.emailQueue.add('order-confirmed', { orderId: 42 }, { attempts: 3, backoff: { type: 'exponential', delay: 1000 } })`; `@Processor('email') export class EmailProcessor extends WorkerHost { async process(job: Job) { … } }`. |
| WebSockets | `@nestjs/websockets` + `@nestjs/platform-socket.io` (Socket.IO default; `ws` adapter exists). `@WebSocketGateway({ cors: { origin: 'https://shop.example' } })`; `@WebSocketServer() server: Server`; `@SubscribeMessage('watchOrder') watch(@MessageBody() orderId: number, @ConnectedSocket() client: Socket)`; `client.join('order:42')`; `this.server.to('order:42').emit('orderStatus', { orderId: 42, status: 'shipped' })`. Hooks `OnGatewayInit` (`afterInit`), `OnGatewayConnection` (`handleConnection`), `OnGatewayDisconnect`. `WsException`. Guards, pipes and filters work on gateways. Several instances: `@socket.io/redis-adapter` named only. |
| Microservices | `@nestjs/microservices`. Transports: TCP, Redis, NATS, MQTT, RabbitMQ (`Transport.RMQ`), Kafka, gRPC. `NestFactory.createMicroservice<MicroserviceOptions>(InventoryModule, { transport: Transport.TCP, options: { port: 4001 } })`. `@MessagePattern({ cmd: 'reserve' })` (request-response) and `@EventPattern('order.paid')` (fire-and-forget); `@Payload()`. Client: `ClientsModule.register([{ name: 'INVENTORY', transport: Transport.TCP, options: { port: 4001 } }])`, `@Inject('INVENTORY') private readonly inventory: ClientProxy`, `await firstValueFrom(this.inventory.send({ cmd: 'reserve' }, dto).pipe(timeout(2000)))`, `this.inventory.emit('order.paid', event)`. `RpcException`. Hybrid: `app.connectMicroservice(options)`, `await app.startAllMicroservices()`. |
| Security | `@nestjs/throttler`: `ThrottlerModule.forRoot([{ ttl: 60_000, limit: 10 }])` (ms), `{ provide: APP_GUARD, useClass: ThrottlerGuard }` → 429; `@Throttle({ default: { limit: 5, ttl: 60_000 } })`, `@SkipThrottle()`. `app.use(helmet())` (`helmet` package). `app.enableCors({ origin: 'https://shop.example', credentials: true })`. Behind a proxy: `app.set('trust proxy', 1)` on `NestExpressApplication`. |
| Production | `new Logger(OrdersService.name)`, `logger.log/warn/error`; `NestFactory.create(AppModule, { logger: new ConsoleLogger({ json: true }) })` (JSON logs, new in 11); `bufferLogs: true`; `nestjs-pino` named only. `@nestjs/terminus`: `HealthCheckService`, `TypeOrmHealthIndicator`, `@HealthCheck() check() { return this.health.check([() => this.db.pingCheck('database')]); }` on `GET /health`. Fastify: `NestFactory.create<NestFastifyApplication>(AppModule, new FastifyAdapter())`; Express middleware does not run there. Docker: multi-stage build, `npm ci`, `nest build`, `node dist/main` (fence `text`). |

### Flow and MDX rules

- One `<Flow label w={24} h nodes hops />` right after each step's `<StepMeta>`; `h` 8-12; 4-8 hops; at most 6-8
  nodes; at least 2.5 units between boxes a message travels between; message labels of 20 characters or fewer. Each
  `note` says **why**, and agrees with the prose.
- **What a Flow shows in this track: a request or a dependency moving through Nest.** Node names and kinds:
  `client` or `web shop` (client), `NestFactory` / `injector` / `test runner` (worker), a module (`plain`,
  `sub: '@Module'`), controllers and services (`server`, `sub` = file name or decorator), `Postgres` / `orders db`
  (db), `Redis` (cache), `email queue` (queue), `payment provider` (external), an interface token
  (`interface`, dashed). The lesson's subject (a guard, a pipe, an interceptor, a filter, a dynamic module) is
  `kind: 'pattern'`. Hops: `request` = an HTTP request or a method call; `data` = an instance or option injected, or
  metadata read (label it `ProductsService`, `PG_POOL`, `roles: admin`); `response` = a reply or a check that passes;
  `error` = an exception (label it with the status, `403 Forbidden`); `event` = an emitted event or a queued job;
  `{ at }` = work inside one node. Use `zones` for module boundaries and the pipeline stages, and `tag` for state
  (`singleton`, `request-scoped`, `cached`, `qty: 11`).
- Decorators, generics and objects in **prose** go in backticks: `@Get(':id')`, `Repository<Product>`,
  `{ provide: PAYMENTS, useClass: FakePayments }`, `() => User`. Never a bare set like `{A, B}`; no double quotes
  inside attribute values; `\'` inside `'…'` strings; no `//` comment line directly above an `export` (most Nest
  samples start with `export class`, so put a blank line between a comment and it). Inside Flow props (JS strings),
  braces and `<T>` are fine.
- Code fences: `ts` for Nest code, `bash` for the CLI, `json` for config files and response bodies, `http` for raw
  exchanges, `text` for a Dockerfile or a folder tree. Every track's limits apply: **at most 2 blocks per step, 25
  lines each, lines of 80 characters or fewer** (aim for 5-15 lines of 72 characters or fewer). Leave out imports
  unless the import is the point (say which package in the prose). Do not repeat a whole block in a later step.
- Each step follows "Explaining clearly" in `docs/authoring.md`: the question, terms defined, why before how, a worked
  example with shop values, then code walked through. Where it helps, one sentence names the Express equivalent from
  the Backend track.
- Links: Backend `#/backend/<slug>` (`dp-dependency-injection`, `dp-chain-middleware`, `dp-layered`,
  `dp-repository-uow`, `dp-observer-events`, `dp-outbox`, `validation-errors`, `api-versioning`, `rest-design`,
  `request-response`, `methods-status-codes`, `sql-basics`, `joins`, `transactions`, `migrations`, `sessions-tokens`,
  `password-hashing`, `app-caching`, `background-jobs`, `idempotency`, `logging`, `metrics-tracing`,
  `unit-integration-tests`); TypeScript `#/typescript/classes-structural`, `typescript-today`, `runtime-validation`,
  `typing-express-api`; Testing `#/testing/unit-tests`, `test-doubles`, `api-testing`, `contract-testing`; Frameworks
  `#/frameworks/ng-dependency-injection`, `ng-rxjs-interop`; System Design `#/system-design/microservices`, `queues`,
  `pubsub`, `realtime`, `caching`, `authorization`, `rate-limiting`, `observability`; within the track
  `#/nestjs/<slug>`. Writers check a linked lesson's exact title in its frontmatter.
- Frontmatter: `title`, `order`, `group`, `summary`, `minutes`, `level`, `status: ready`, `learn` (4-6 items, each
  pointing at the step that first teaches it). Quote strings that contain `:` or `&`.

### Overlap headings (read before writing; do not repeat these steps)

- `backend/dp-dependency-injection`: Reaching for globals; Constructor injection; The composition root; Swapping fakes
  in tests; Depend on interfaces; Lifetimes: process and request; DI containers; Service locator and trade-offs.
- `backend/dp-chain-middleware`: One request, many checks; Chain of Responsibility; Express middleware is a chain;
  Stopping the chain; Order matters; The onion: before and after next(); Errors take their own path; Where each link
  belongs.
- `backend/dp-layered`: The fat controller; Three layers; What goes where; Only call downward; DTOs at the edges;
  Testing one layer at a time; When layers become ceremony.
- `backend/validation-errors`: Never trust input; Validate at the edge; One schema, one source of truth; Syntax,
  semantics, conflict; A consistent error body; All errors at once; Do not leak internals; Validation is not
  sanitisation.
- `backend/sessions-tokens`: Logged in, then forgotten; A session row in Postgres; Logout, revocation and fresh IDs;
  Inside a JWT; The signature: one key or two; Verify everything, pin the algorithm; The revocation problem; Where the
  client keeps it; Choosing.
- `backend/transactions`: An order that half-happens; BEGIN, COMMIT, ROLLBACK; What COMMIT promises; One client per
  transaction; Two checkouts, one Mug; Let the database decide; Isolation levels in Postgres; Retries and deadlocks;
  Keep transactions short.
- `backend/app-caching`: Measure first; Cache-aside with a Map; What goes in the key; TTL and staleness; Invalidate
  after the commit; Bounded size and LRU; One cache per process; Stampede on expiry; Errors, misses and negatives.
- `backend/background-jobs`: Slow work in the request; Answer now, work later; Commit, then enqueue?; The job row joins
  the transaction; Claiming jobs with SKIP LOCKED; A worker dies mid-job; Retries and failed jobs; Nightly jobs, run
  once; Running the workers.

## Track file

`content/nestjs/_track.yaml`:

```yaml
title: NestJS
description: "The shop API rebuilt in NestJS: modules and dependency injection, the request pipeline, data and auth, testing, integrations and production."
color: nestjs
order: 8
modules:
  - id: nest-core
    title: "Core Building Blocks"
    groups: ["Getting Started", "Dependency Injection"]
  - id: request-pipeline
    title: "The Request Pipeline"
    groups: ["Pipeline Pieces", "Input & Errors"]
  - id: data-auth
    title: "Data & Auth"
    groups: ["Configuration & Data", "Auth"]
  - id: testing-production
    title: "Testing, Integrations & Production"
    groups: ["Testing", "Integrations", "Production"]
```

## Lessons

Every step has one `<StepMeta short kind />` and one `<Flow>`. Step lines give **title** (kind): content. **Code**
marks a step with a code block (at most 2 per step). Writers may adjust step titles slightly. Slugs, orders, groups,
levels and summaries stay fixed, because other lessons link to them. Every lesson has 9 steps; 7-10 are allowed.

### Module `nest-core` (8 lessons)

#### Group "Getting Started"

**N1. `why-nestjs`: "Why NestJS" (order 1, beginner, 13 min)**
Summary: "What NestJS adds on top of Express: modules, controllers and providers wired by a DI container, and the shop API you will rebuild with them."
Intro: the track opener. It names the Backend shop API as the starting point, links `#/backend/dp-dependency-injection`
and `#/backend/dp-layered` as prerequisites, and explains the Flow controls.
1. **The Express app that grew** (problem): one `app.js` with 40 routes, a pool imported everywhere, and every team
   structuring it differently.
2. **A framework, not a library** (idea): Nest owns the structure and calls your code (inversion of control); the
   design follows Angular (link `ng-dependency-injection`).
3. **Three building blocks** (idea): module, controller, provider; a request walks controller → service → database.
4. **Decorators carry the wiring** (technique): `@Module`, `@Controller`, `@Injectable` attach metadata; the two
   tsconfig flags and `reflect-metadata`. **Code**.
5. **On top of Express** (idea): platform adapters; Express 5 by default in Nest 11; Fastify; npm Express middleware
   still works.
6. **The same route, twice** (case): `GET /products/:id` in Express and in Nest, side by side. **Code** (2 blocks).
7. **What it costs** (idea): decorators, more files, the learning curve, startup time; when plain Express is enough.
8. **The shop API map** (solution): Products, Orders, Users and Auth modules, and which lesson builds which piece.
9. **Recap** (recap).

**N2. `cli-project`: "The CLI & Project Anatomy" (order 2, beginner, 13 min)**
Summary: "Create the shop API with the Nest CLI, read every generated file, run it in watch mode, and generate a whole resource in one command."
1. **A blank folder** (problem): what to install, where files go.
2. **nest new** (technique): install the CLI, `nest new shop-api --strict`, Node 20+. **Code** (`bash`).
3. **main.ts** (technique): `NestFactory.create(AppModule)` and `listen`; what bootstrapping does. **Code**.
4. **Module, controller, service** (idea): the generated trio and how they reference each other.
5. **Run and build** (technique): `npm run start:dev`, `nest build` → `dist/`, `node dist/main`; the decorator flags in
   `tsconfig.json`.
6. **nest generate** (technique): `nest g module products`, `nest g controller`, `nest g service`; the CLI edits the
   module for you.
7. **nest g resource** (solution): the CRUD skeleton for `orders`. **Code** (`bash` command plus a `text` tree).
8. **Folder by feature** (case): `src/products`, `src/orders`, a `common/` folder, the generated `*.spec.ts` files.
9. **Recap** (recap).

**N3. `modules`: "Modules" (order 3, beginner, 14 min)**
Summary: "Split the shop API into feature modules, decide what each one exports, share providers without globals, and read the module graph Nest builds at startup."
Overlap: `dp-layered` (link).
1. **Everything in AppModule** (problem): 20 providers in one file, and anything can use anything.
2. **A feature module** (technique): `ProductsModule` with its controller and service. **Code**.
3. **Encapsulation** (idea): providers are private until exported.
4. **imports and exports** (technique): `OrdersModule` imports `ProductsModule` to use `ProductsService`; the "can't
   resolve dependencies" error when the export is missing. **Code**.
5. **The module graph** (idea): Nest scans from `AppModule`; one `ProductsService` instance is shared by every
   importer.
6. **Shared modules and re-exports** (technique): a `DatabaseModule` that many modules import; re-exporting a module.
7. **@Global, sparingly** (idea): `ConfigModule` with `isGlobal`; why globals hide dependencies again.
8. **Circular imports** (case): Orders ↔ Users; `forwardRef` on both sides, and the better fix (extract a module or
   use an event).
9. **Recap** (recap).

**N4. `controllers-routing`: "Controllers & Routing" (order 4, beginner, 15 min)**
Summary: "Map HTTP requests to methods: route decorators, params, query and body, status codes and headers, async handlers, and why you rarely touch res."
Overlap: `request-response`, `rest-design`, `methods-status-codes` (link).
1. **From URL to method** (problem): Express callbacks vs a class with one method per route.
2. **@Controller and route decorators** (technique): `ProductsController` with `GET`, `GET :id`, `POST`, `PATCH`.
   **Code**.
3. **Reading the request** (technique): `@Param`, `@Query`, `@Body`, `@Headers`; every param is a string until a pipe
   converts it (forward link `pipes`).
4. **Return a value** (idea): JSON serialisation; 200 and POST 201; `@HttpCode(204)`, `@Header`.
5. **Async handlers** (technique): return a Promise; a thrown `NotFoundException` becomes 404. **Code**.
6. **@Res and library-specific mode** (idea): what you lose; `passthrough: true`.
7. **Route order and wildcards** (technique): `products/featured` declared before `products/:id`; Express 5 named
   wildcards.
8. **Versioning routes** (case): URI versioning and `@Version('2')` → `/v2/products` (link `api-versioning`).
9. **Recap** (recap).

#### Group "Dependency Injection"

**N5. `providers-di`: "Providers & Dependency Injection" (order 5, beginner, 15 min)**
Summary: "Let Nest build your services: @Injectable providers, constructor injection by type, how the injector resolves a graph at startup, and singletons by default."
Overlap: `dp-dependency-injection` (link; this lesson is Nest's container), `ng-dependency-injection`.
1. **new everywhere** (problem): a controller that builds its own service and pool.
2. **@Injectable and registration** (technique): a provider in `providers`, a typed constructor parameter. **Code**.
3. **Injection by type** (idea): `design:paramtypes`; why an interface cannot be a token (forward link
   `custom-providers`).
4. **How the injector resolves** (technique): leaves first, each instance built once and cached.
5. **Singletons by default** (idea): one instance for the app; no per-request state in fields.
6. **Layers as providers** (technique): `OrdersService` → `ProductsService` and a repository. **Code**.
7. **Reading resolution errors** (case): the `?` position and the four usual causes (missing provider, missing
   export/import, circular import, `import type`).
8. **Optional and property injection** (technique): `@Optional()`, `@Inject()` on a field, why constructors win.
9. **Recap** (recap).

**N6. `custom-providers`: "Custom Providers & Injection Tokens" (order 6, intermediate, 15 min)**
Summary: "Inject what isn't a class: values, factories and aliases, string and symbol tokens for interfaces, and a pg Pool built asynchronously at startup."
1. **A Pool is not @Injectable** (problem): the Backend track's `pg` Pool and a `Payments` interface.
2. **The provider object** (idea): `{ provide, useClass }` is the long form of `providers: [X]`.
3. **useValue** (technique): constants, and a fake for tests.
4. **Tokens for interfaces** (technique): `PAYMENTS = Symbol('PAYMENTS')` and `@Inject(PAYMENTS)`. **Code**.
5. **useClass by environment** (technique): `StripePayments` in production, `FakePayments` locally.
6. **useFactory and inject** (technique): an async `PG_POOL` factory that reads `ConfigService` and runs
   `SELECT 1`; Nest waits for it before startup. **Code**.
7. **useExisting** (technique): an alias: two tokens, one instance.
8. **Exporting PG_POOL** (case): `DatabaseModule` exports it, and a `ProductsRepository` calls `pool.query` as in the
   Backend track; closing it on shutdown (forward link `scopes-lifecycle`).
9. **Recap** (recap).

**N7. `scopes-lifecycle`: "Injection Scopes & Lifecycle Hooks" (order 7, advanced, 15 min)**
Summary: "Control how long providers live: singleton, request and transient scopes, how request scope spreads up the chain, and the hooks Nest calls at startup and shutdown."
Overlap: `dp-dependency-injection` "Lifetimes: process and request" (link).
1. **State that leaked between requests** (problem): a `currentUser` field on a singleton shows Ana's orders to
   another shopper.
2. **Three scopes** (idea): DEFAULT, REQUEST, TRANSIENT.
3. **Request scope** (technique): `Scope.REQUEST` and `@Inject(REQUEST)`. **Code**.
4. **Scope bubbles up** (idea): the controller and everything in between become request-scoped; the cost per request.
5. **Usually better** (solution): pass values as arguments, or use `AsyncLocalStorage`.
6. **Transient** (technique): one instance per consumer; a logger with its owner's name.
7. **Lifecycle hooks** (technique): the five hooks and their order. **Code**.
8. **Graceful shutdown** (case): `enableShutdownHooks()`, SIGTERM, close the `PG_POOL` after in-flight requests.
9. **Recap** (recap).

**N8. `dynamic-modules`: "Dynamic Modules" (order 8, advanced, 15 min)**
Summary: "Build configurable modules like ConfigModule and TypeOrmModule: forRoot and forFeature, async options from config, and the ConfigurableModuleBuilder that writes the boilerplate."
1. **A module that needs options** (problem): `PaymentsModule` needs an API key and a mode.
2. **Static vs dynamic** (idea): a fixed `@Module` vs a static method that returns a `DynamicModule`.
3. **forRoot by hand** (technique): an options provider plus `PAYMENTS`, exported. **Code**.
4. **register, forRoot, forFeature** (idea): what each name promises.
5. **forRootAsync** (technique): `imports`, `inject: [ConfigService]`, `useFactory`. **Code**.
6. **ConfigurableModuleBuilder** (solution): `ConfigurableModuleClass` and `MODULE_OPTIONS_TOKEN`. **Code**.
7. **Reading library modules** (case): `ConfigModule.forRoot`, `TypeOrmModule.forRootAsync` + `forFeature` now read
   plainly.
8. **When not to** (idea): a plain module with a `useFactory` provider is often enough.
9. **Recap of the module** (recap).

### Module `request-pipeline` (8 lessons)

#### Group "Pipeline Pieces"

**R1. `request-lifecycle`: "The Request Lifecycle" (order 1, intermediate, 14 min)**
Summary: "Follow one request through Nest: middleware, guards, interceptors, pipes, the handler and exception filters, in what order, and where each one is bound."
Overlap: `dp-chain-middleware` (link; the Express chain); `system-design/request-lifecycle` (the network side; link).
1. **Where does this check go?** (problem): auth, timing and validation all inside the handler.
2. **The order** (idea): the full order from the facts sheet, on one Flow with a zone per stage.
3. **One job each** (idea): middleware sees raw req/res, a guard says yes or no, an interceptor wraps, a pipe
   converts arguments, a filter shapes errors.
4. **Binding levels** (technique): global, controller, route, parameter. **Code**.
5. **Order within a level** (technique): global → controller → route on the way in; interceptors unwind in reverse;
   filters from the route outward.
6. **ExecutionContext** (technique): `getClass`, `getHandler`, `switchToHttp`. **Code**.
7. **APP_GUARD vs useGlobalGuards** (technique): a provider gets DI; `new` in `main.ts` does not.
8. **POST /orders end to end** (case): request-id middleware, `AuthGuard`, `TimingInterceptor`, `ValidationPipe`,
   the handler, a 409 from a filter.
9. **Recap** (recap).

**R2. `middleware`: "Middleware" (order 2, intermediate, 13 min)**
Summary: "Run code before Nest even picks a handler: class and function middleware, applying it with MiddlewareConsumer, global middleware, and what middleware can't see."
Overlap: `dp-chain-middleware` (link; do not re-teach the chain or the onion).
1. **A request id on every log line** (problem).
2. **Class middleware** (technique): `RequestIdMiddleware implements NestMiddleware`. **Code**.
3. **Applying it** (technique): `configure(consumer)`, `forRoutes`, `exclude`. **Code**.
4. **Functional middleware** (technique): a plain function when nothing is injected.
5. **Global middleware** (technique): `app.use(...)` in `main.ts`; npm Express middleware; no DI there.
6. **What middleware can't know** (idea): no `ExecutionContext`, so no handler and no metadata (forward link `guards`).
7. **Middleware with DI** (technique): a class middleware that injects `Logger` or `ConfigService`.
8. **Middleware or interceptor?** (case): request id and raw-body work vs timing one handler.
9. **Recap** (recap).

**R3. `guards`: "Guards" (order 3, intermediate, 14 min)**
Summary: "Decide whether a request may reach its handler: CanActivate, reading the request from ExecutionContext, metadata with Reflector, global guards and public routes."
Note: this lesson teaches the mechanism with an API-key guard. JWT is in `authentication-jwt` and roles are in
`authorization-roles` (forward links).
1. **The same if in every handler** (problem): `if (!key) return 401` copied around.
2. **CanActivate** (idea): `true` continues, `false` → 403, throw for 401.
3. **An API-key guard** (technique): the admin import route checks `x-api-key`. **Code**.
4. **Binding** (technique): `@UseGuards` on a route or controller; `APP_GUARD`.
5. **Metadata with Reflector** (technique): `Reflector.createDecorator` and `reflector.get`. **Code**.
6. **Class and handler metadata** (technique): `getAllAndOverride` vs `getAllAndMerge`.
7. **Public routes** (solution): a global guard plus `@Public()` read with `getAllAndOverride`.
8. **Async guards** (case): look the key up in Postgres; returning `false` vs throwing `UnauthorizedException`.
9. **Recap** (recap).

**R4. `interceptors`: "Interceptors" (order 4, intermediate, 15 min)**
Summary: "Wrap a handler before and after it runs: timing and logging, reshaping responses, timeouts, and hiding fields with ClassSerializerInterceptor, with just enough RxJS."
Overlap: `ng-rxjs-interop` (link for RxJS).
1. **The same timing code everywhere** (problem).
2. **Around the handler** (idea): `intercept(context, next)`; `next.handle()` is an Observable of the result.
3. **Just enough RxJS** (idea): Observable, `pipe`, `tap`, `map`, `catchError`, `timeout`.
4. **A timing interceptor** (technique): time before, `tap` after. **Code**.
5. **Reshaping the response** (technique): `map` to an envelope, and when an envelope hurts clients.
6. **Timeouts** (technique): `timeout(5000)` and `RequestTimeoutException`. **Code**.
7. **Serialization** (technique): `ClassSerializerInterceptor` and `@Exclude()` on `passwordHash`; only class
   instances are transformed. **Code**.
8. **Skipping the handler** (case): `of(cached)` without `next.handle()`; preview of `CacheInterceptor` (link
   `caching`).
9. **Recap** (recap).

**R5. `custom-decorators`: "Custom Decorators & Metadata" (order 5, advanced, 14 min)**
Summary: "Write the decorators the shop keeps repeating: a @CurrentUser parameter decorator, metadata decorators read by guards, and composed decorators with applyDecorators."
Overlap: `classes-structural`, `typescript-today` (decorators; link).
1. **req.user in every handler** (problem): `@Req() req` and a cast.
2. **What a decorator is** (idea): a function that runs when the class is defined; Nest's legacy decorators store
   metadata.
3. **createParamDecorator** (technique): `@CurrentUser()`. **Code**.
4. **Decorator data** (technique): `@CurrentUser('sub')` returns one field.
5. **Pipes on custom params** (technique): `validateCustomDecorators: true`.
6. **Metadata decorators** (technique): `SetMetadata` vs `Reflector.createDecorator`, and why the second is typed.
   **Code**.
7. **applyDecorators** (solution): `@Auth('admin')` from roles, guards and `ApiBearerAuth`. **Code**.
8. **Too much magic** (case): hidden behaviour and order surprises; business rules stay in services.
9. **Recap** (recap).

#### Group "Input & Errors"

**R6. `pipes`: "Pipes & Transformation" (order 6, intermediate, 13 min)**
Summary: "Turn raw strings into the values your handlers expect: built-in Parse pipes, defaults, a custom pipe, a schema pipe, and where pipes bind."
1. **id is a string** (problem): `'7' + 1` and `GET /products/abc` reaching Postgres.
2. **What a pipe does** (idea): transform or throw, per argument, just before the handler.
3. **Parse pipes** (technique): `ParseIntPipe` and friends; `abc` → 400. **Code**.
4. **Options** (technique): `errorHttpStatusCode`, `optional`.
5. **DefaultValuePipe** (technique): a missing `?page` becomes 1; pipes run left to right.
6. **A custom pipe** (technique): `ParseSortPipe` accepts only `price` or `name`. **Code**.
7. **A schema pipe** (solution): a `ZodValidationPipe` with `@UsePipes` (link `runtime-validation`). **Code**.
8. **Where pipes bind** (case): parameter, route, controller, global; one global `ValidationPipe` (forward link
   `validation-dtos`).
9. **Recap** (recap).

**R7. `validation-dtos`: "Validation & DTOs" (order 7, intermediate, 15 min)**
Summary: "Validate request bodies with DTO classes and class-validator: a global ValidationPipe, whitelisting unknown fields, nested order items, transformed types and derived update DTOs."
Overlap: `validation-errors` (link; the HTTP side), `runtime-validation`.
1. **The body that lied** (problem): `{ items: [{ productId: 1, qty: 0 }], isAdmin: true }`.
2. **DTO classes** (idea): classes, because interfaces vanish at runtime.
3. **class-validator** (technique): `OrderItemDto` with `@IsInt`, `@Min(1)`, `@Max(10)`. **Code**.
4. **The global ValidationPipe** (technique): `whitelist`, `forbidNonWhitelisted`, `transform`. **Code**.
5. **The 400 body** (case): the exact JSON for `qty: 11` and for `isAdmin`. **Code** (`json`).
6. **Nested arrays** (technique): `@ValidateNested({ each: true })`, `@Type(() => OrderItemDto)`, `@ArrayMinSize(1)`.
7. **transform** (technique): DTO instances; query strings with `@Type(() => Number)` or implicit conversion.
8. **Mapped types** (solution): `UpdateProductDto extends PartialType(CreateProductDto)`, `PickType`, `OmitType`.
   **Code**.
9. **Recap** (recap).

**R8. `exception-filters`: "Exceptions & Exception Filters" (order 8, intermediate, 14 min)**
Summary: "Turn failures into consistent HTTP errors: built-in HttpExceptions, the default error body, domain errors mapped at the edge, your own filter, and the whole pipeline once more."
Overlap: `validation-errors` "A consistent error body", "Do not leak internals" (link).
1. **A 500 for an empty shelf** (problem): `OutOfStockError` from `OrdersService` reaches the client as 500.
2. **The built-in layer** (idea): `HttpException` → `{ statusCode, message, error }`; anything else → 500.
3. **Built-in exceptions** (technique): `NotFoundException`, `ConflictException('Mug is out of stock')`, `cause`.
   **Code**.
4. **Domain errors** (idea): services throw `OutOfStockError`, not HTTP errors; the edge maps them.
5. **An exception filter** (technique): `@Catch(OutOfStockError)` → 409. **Code**.
6. **ArgumentsHost** (technique): `switchToHttp`, the response, `HttpAdapterHost`.
7. **Binding filters** (technique): `@UseFilters`, `APP_FILTER`, a catch-all `@Catch()` that logs and returns a
   generic 500.
8. **The whole pipeline once more** (case): `POST /orders` failing at each stage: 401 guard, 400 pipe, 408 timeout,
   409 filter.
9. **Recap of the module** (recap).

### Module `data-auth` (5 lessons)

#### Group "Configuration & Data"

**D1. `configuration`: "Configuration" (order 1, intermediate, 13 min)**
Summary: "Read settings from the environment the Nest way: ConfigModule and ConfigService, validating env at startup, namespaced and typed config, and secrets that stay out of git."
1. **process.env everywhere** (problem): `DATABSE_URL` misspelt and found in production.
2. **ConfigModule.forRoot** (technique): `.env`, `isGlobal`, `cache`. **Code**.
3. **ConfigService** (technique): `get<string>` vs `getOrThrow`.
4. **Validate at startup** (technique): a `validate` function, or a Joi `validationSchema`; the app refuses to boot.
   **Code**.
5. **Namespaces** (technique): `registerAs('database', …)` and `load`.
6. **Typed injection** (technique): `@Inject(databaseConfig.KEY)` with `ConfigType`. **Code**.
7. **Environments** (idea): `envFilePath` order; the real environment wins over `.env`.
8. **Secrets** (case): `.env` in `.gitignore`, `.env.example`, secrets from the platform.
9. **Recap** (recap).

**D2. `typeorm-entities`: "Databases with TypeORM" (order 2, intermediate, 15 min)**
Summary: "Connect the shop API to Postgres with TypeORM: the module set up from config, a Product entity, the injected Repository, and what an ORM hides compared with plain pg."
Overlap: `sql-basics`, `dp-repository-uow` (link).
1. **Hand-written mapping** (problem): `price_cents` → `priceCents` in every query of the `PG_POOL` repository.
2. **What an ORM does** (idea): entities, mapping, a query builder, and the cost (hidden SQL); Prisma in one sentence.
3. **TypeOrmModule.forRootAsync** (technique): from `ConfigService`, `autoLoadEntities`, `synchronize: false`.
   **Code**.
4. **An entity** (technique): `Product` mapped to `products`. **Code**.
5. **forFeature and @InjectRepository** (technique): `Repository<Product>` in `ProductsService`. **Code**.
6. **Repository methods** (technique): `find`, `findOneBy` (null → `NotFoundException`), `save`, `update`, `delete`.
7. **QueryBuilder and raw SQL** (technique): when the API is not enough; parameters, never string concatenation.
8. **Errors and types** (case): a duplicate name → `QueryFailedError` `23505` → 409 through a filter (link
   `exception-filters`); `bigint` and `numeric` as strings.
9. **Recap** (recap).

**D3. `relations-transactions`: "Relations, Transactions & Migrations" (order 3, advanced, 16 min)**
Summary: "Model orders with items and users, load relations without N+1 queries, place an order in one transaction that locks stock, and evolve the schema with migrations."
Overlap: `joins`, `transactions`, `migrations` (link).
1. **An order is four writes** (problem): the order, its items and two stock updates, half-written on a crash.
2. **Relations** (technique): `Order` → `User` (`@ManyToOne`), `Order` → `OrderItem` (`@OneToMany`). **Code**.
3. **Loading relations** (technique): `relations: { items: { product: true } }`; the N+1 trap.
4. **Transactions** (technique): `dataSource.transaction(async (manager) => …)`; every query goes through
   `manager`. **Code**.
5. **Locking stock** (technique): `pessimistic_write`, or a conditional `UPDATE … WHERE stock >= qty`; two checkouts,
   one Mug (link `transactions`).
6. **Where the transaction lives** (idea): the service owns it; repositories take a manager.
7. **Migrations** (technique): `data-source.ts`, `migration:generate`, `migration:run`. **Code** (`bash`).
8. **Placing an order** (case): `POST /orders` end to end; the Mug sells out, the second order gets 409, nothing is
   half-written.
9. **Recap** (recap).

#### Group "Auth"

**D4. `authentication-jwt`: "Authentication with JWT" (order 4, intermediate, 16 min)**
Summary: "Sign shoppers in and protect routes: check passwords, issue a JWT with JwtService, verify it in a global guard, mark public routes, and read the user with @CurrentUser."
Overlap: `sessions-tokens`, `password-hashing` (link; do not re-explain JWT structure or hashing).
1. **Anyone can read order 42** (problem).
2. **The plan** (idea): `AuthModule`, `UsersService`, `JwtModule`; login → token → guard on every request.
3. **Checking the password** (technique): `findByEmail`, a hash compare, one vague `UnauthorizedException`.
4. **Issuing a token** (technique): `JwtModule.registerAsync`, `signAsync({ sub, email, role })`. **Code**.
5. **The AuthGuard** (technique): read the Bearer token, `verifyAsync`, set `request.user`. **Code**.
6. **Global by default, public by choice** (solution): `APP_GUARD` plus `@Public()` on `/auth/login` and
   `GET /products` (link `guards`).
7. **@CurrentUser** (technique): the typed user in handlers (link `custom-decorators`).
8. **Passport, or not** (case): the `@nestjs/passport` version in brief; refresh tokens link `sessions-tokens`.
9. **Recap** (recap).

**D5. `authorization-roles`: "Authorization: Roles & Ownership" (order 5, intermediate, 15 min)**
Summary: "Decide what a signed-in user may do: a @Roles decorator and RolesGuard, ownership checks for orders, 403 versus 404, and when to reach for policies."
Overlap: `system-design/authorization` (link).
1. **A customer ships an order** (problem): `PATCH /orders/42/status` by Ana.
2. **Who vs what** (idea): authentication (401) vs authorization (403).
3. **@Roles and RolesGuard** (technique): `Reflector.createDecorator<Role[]>()` and the check. **Code**.
4. **Guard order** (technique): `AuthGuard` before `RolesGuard`, whether global or in `@UseGuards`.
5. **Ownership** (technique): `GET /orders/:id` for the owner or an admin; the check in the service. **Code**.
6. **403 or 404** (idea): do not reveal that someone else's order exists.
7. **Policies** (solution): a `can(user, action, order)` function; CASL in one sentence.
8. **A rules table** (case): role × route → status, ready to become e2e tests (forward link `e2e-testing`).
9. **Recap of the module** (recap).

### Module `testing-production` (9 lessons)

#### Group "Testing"

**T1. `unit-testing`: "Unit Tests with the Testing Module" (order 1, intermediate, 15 min)**
Summary: "Test Nest providers in isolation: Test.createTestingModule, mocks supplied as providers, overriding providers and guards, and testing a guard or pipe on its own."
Overlap: `testing/unit-tests`, `testing/test-doubles`, `unit-integration-tests` (link; this is the Nest wiring).
1. **new OrdersService(?, ?, ?)** (problem): building the graph by hand in every test.
2. **Jest in a Nest project** (idea): what `nest new` scaffolds; Vitest needs SWC for decorator metadata.
3. **createTestingModule** (technique): `OrdersService` with a mocked repository via `getRepositoryToken`. **Code**.
4. **Mocks as providers** (technique): `useValue` with `jest.fn()`, `useClass: FakePayments`.
5. **A rule test** (technique): stock 0 → `OutOfStockError`. **Code**.
6. **overrideProvider and overrideGuard** (technique): on a module that imports real modules; the `APP_GUARD`
   limit.
7. **Pieces alone** (technique): `new RolesGuard(new Reflector())` with a hand-made `ExecutionContext`.
8. **What not to unit test** (case): controllers that only delegate; queries belong in e2e or integration tests.
9. **Recap** (recap).

**T2. `e2e-testing`: "End-to-End Tests" (order 2, intermediate, 15 min)**
Summary: "Boot the whole shop API in a test: createNestApplication, supertest requests through guards and pipes, a real Postgres, and tokens for signed-in users."
Overlap: `testing/api-testing`, `unit-integration-tests` "A real Postgres for tests" (link; do not redo
Testcontainers).
1. **Unit tests pass, the route 500s** (problem): `main.ts` has a global pipe the tests never saw.
2. **The test app** (technique): import `AppModule`, `createNestApplication`, `init`, `close`. **Code**.
3. **One setup for both** (solution): a `configureApp(app)` function called by `main.ts` and by the tests.
4. **supertest** (technique): `POST /orders` → 201. **Code**.
5. **Signed in** (technique): log in once in `beforeAll` and reuse the Bearer token.
6. **The database** (technique): a test Postgres, migrations before, truncate between tests.
7. **Negative cases** (technique): 400 for qty 11, 401 without a token, 403 for Ana shipping, 409 out of stock (the
   table from `authorization-roles`).
8. **Outside services** (case): `overrideProvider(PAYMENTS).useClass(FakePayments)`.
9. **Recap** (recap).

#### Group "Integrations"

**T3. `openapi`: "OpenAPI with Swagger" (order 3, intermediate, 13 min)**
Summary: "Generate living API docs from controllers and DTOs: SwaggerModule, @ApiProperty and the CLI plugin, auth in the docs, and a spec clients can generate code from."
1. **Docs that drift** (problem): a wiki page still says `price`.
2. **OpenAPI** (idea): a machine-readable description; Swagger UI renders it.
3. **SwaggerModule** (technique): `DocumentBuilder`, `createDocument`, `setup('docs', …)`. **Code**.
4. **Describing DTOs** (technique): `@ApiProperty({ minimum: 1, maximum: 10 })`; the CLI plugin. **Code** (`json`
   for `nest-cli.json`).
5. **Responses and tags** (technique): `@ApiTags`, `@ApiCreatedResponse`, `@ApiNotFoundResponse`.
6. **Auth in the docs** (technique): `addBearerAuth()` and `@ApiBearerAuth()`.
7. **Mapped types keep metadata** (technique): `PartialType` from `@nestjs/swagger`.
8. **The spec as a contract** (case): export `/docs-json` in CI, generate a client for the web shop (link
   `contract-testing`).
9. **Recap** (recap).

**T4. `caching`: "Caching" (order 4, intermediate, 13 min)**
Summary: "Cache the shop's hot reads with @nestjs/cache-manager: CacheInterceptor for GET routes, manual get and set, TTLs in milliseconds, a shared store for many instances, and invalidation."
Overlap: `app-caching` (link; cache-aside, keys and stampede are taught there), `system-design/caching`.
1. **GET /products on every page view** (problem).
2. **CacheModule** (technique): `register({ isGlobal, ttl })`; milliseconds. **Code**.
3. **CacheInterceptor** (technique): GET responses by URL; `@CacheKey`, `@CacheTTL`.
4. **What auto-caching gets wrong** (idea): per-user responses; never cache `/orders/:id` by URL.
5. **Manual cache-aside** (technique): `CACHE_MANAGER`, `get`, `set`, `del`. **Code**.
6. **Invalidation** (technique): delete `products:all` after `PATCH /products/:id` commits.
7. **A shared store** (technique): several instances need Redis; `@keyv/redis` named only.
8. **The stale price** (case): a TTL alone vs explicit invalidation.
9. **Recap** (recap).

**T5. `events-queues`: "Events, Scheduling & Queues" (order 5, intermediate, 15 min)**
Summary: "Move work out of the request: in-process events with EventEmitter, cron jobs with @nestjs/schedule, and durable background jobs with BullMQ and Redis."
Overlap: `background-jobs`, `dp-observer-events`, `system-design/queues` (link).
1. **Checkout waits for the email** (problem): 800 ms of SMTP inside `POST /orders`.
2. **In-process events** (technique): `emit('order.paid', …)` and `@OnEvent`. **Code**.
3. **What events don't promise** (idea): same process, lost on a crash, no retry.
4. **Scheduled jobs** (technique): `@Cron('0 3 * * *')`; with 3 instances it runs 3 times (link `background-jobs`
   "Nightly jobs, run once").
5. **Durable queues** (technique): `BullModule`, `registerQueue`, `@InjectQueue`, `add`. **Code**.
6. **A processor** (technique): `@Processor('email')` and `WorkerHost`. **Code**.
7. **Retries and failures** (technique): `attempts`, exponential `backoff`, failed jobs.
8. **Choosing** (case): event, cron or queue for the confirmation email, the nightly report and cache invalidation;
   the outbox for consistency (link `dp-outbox`).
9. **Recap** (recap).

**T6. `websockets`: "WebSockets & Gateways" (order 6, intermediate, 14 min)**
Summary: "Push order status to the shopper in real time: a Socket.IO gateway, subscribing to messages, rooms per order, auth on sockets, and scaling past one instance."
Overlap: `system-design/realtime` (link).
1. **Polling for shipped** (problem): the order page asks every 5 seconds.
2. **Gateways** (idea): `@WebSocketGateway()` is a provider; Socket.IO by default.
3. **Handling messages** (technique): `@SubscribeMessage('watchOrder')`. **Code**.
4. **Rooms** (technique): `client.join('order:42')`.
5. **Pushing from the server** (technique): `@WebSocketServer()` and `@OnEvent('order.shipped')` → `server.to(...)`.
   **Code**.
6. **Auth on sockets** (technique): verify the token in `handleConnection`; guards on messages; `WsException`.
7. **Connection hooks** (technique): `afterInit`, `handleConnection`, `handleDisconnect`.
8. **More than one instance** (case): the shopper on instance A, the event on B; the Redis adapter.
9. **Recap** (recap).

**T7. `microservices`: "Microservices & Transports" (order 7, advanced, 15 min)**
Summary: "Split work into services with @nestjs/microservices: transports, message and event patterns, a ClientProxy, hybrid apps, and what changes when the network sits between calls."
Overlap: `system-design/microservices`, `pubsub`, `queues` (link).
1. **Inventory in its own process** (problem).
2. **Transports** (idea): TCP, Redis, NATS, MQTT, RabbitMQ, Kafka, gRPC behind one model.
3. **A microservice** (technique): `createMicroservice` on TCP port 4001. **Code**.
4. **Message patterns** (technique): `@MessagePattern({ cmd: 'reserve' })` and `@Payload()`.
5. **Calling it** (technique): `ClientsModule`, `ClientProxy.send`, `firstValueFrom`. **Code**.
6. **Event patterns** (technique): `emit` and `@EventPattern('order.paid')`.
7. **Hybrid apps** (technique): `connectMicroservice` and `startAllMicroservices`.
8. **The network is not a method call** (case): `timeout`, `RpcException`, retries and idempotency (link
   `idempotency`).
9. **Recap** (recap).

#### Group "Production"

**T8. `security-essentials`: "Security Essentials" (order 8, intermediate, 13 min)**
Summary: "Harden the shop API: rate limiting with @nestjs/throttler, helmet headers, CORS for the web shop, proxies, input limits, and errors that leak nothing."
Overlap: `system-design/rate-limiting` (link).
1. **Login under attack** (problem): 10,000 password guesses an hour.
2. **Rate limiting** (technique): `ThrottlerModule` and a global `ThrottlerGuard` → 429. **Code**.
3. **Per-route limits** (technique): `@Throttle` on `/auth/login`, `@SkipThrottle`.
4. **helmet** (technique): `app.use(helmet())`; which headers it sets.
5. **CORS** (technique): `enableCors` for `https://shop.example` with credentials. **Code**.
6. **Behind a proxy** (case): every client shares the load balancer's IP until `trust proxy` is set.
7. **Input limits** (technique): body size, `whitelist`, parameters in SQL.
8. **Errors that leak** (idea): no stack traces; a generic 500 (link `exception-filters`).
9. **Recap** (recap).

**T9. `production-ready`: "Production-Ready Nest" (order 9, intermediate, 15 min)**
Summary: "Ship the shop API: structured logs, health checks with Terminus, graceful shutdown, a production build in Docker, the Fastify adapter, and a map of the whole track."
Overlap: `logging`, `metrics-tracing`, `system-design/observability` (link).
1. **It works on my laptop** (problem).
2. **Logging** (technique): `Logger` with context, JSON logs with `ConsoleLogger`, `bufferLogs`. **Code**.
3. **Health checks** (technique): Terminus and `pingCheck('database')` on `/health`. **Code**.
4. **Graceful shutdown** (technique): the deploy sends SIGTERM; hooks close the pool (link `scopes-lifecycle`).
5. **A production build** (technique): a multi-stage Docker build and `node dist/main`. **Code** (`text`).
6. **Express or Fastify** (idea): the adapter swap and what breaks.
7. **Structure that scales** (solution): feature modules, `common/`, config, one `configureApp`.
8. **The whole shop API** (case): one `POST /orders` through every piece of the track.
9. **Recap of the track** (recap).

## Tasks

Agents never run `npm run build`. Each task builds to `node_modules/.cache/nest-<task>`.

### Task 1: Wire the NestJS track (`implementer`, test-first; do first)

**Files:** `content/nestjs/_track.yaml` (new), `src/styles/tokens.css`, `src/styles/tokens.test.ts`, `src/ui/Icon.tsx`,
`src/ui/Icon.test.tsx`, `src/app/accent.ts`, `src/app/accent.test.ts`, `src/content-index/lesson-limits.ts`,
`src/content-index/content-lint.test.ts`, `README.md`, `docs/authoring.md`, `CLAUDE.md` (only after the user
confirms, Open question 1). This is more than 4 files, but every change is one to four lines, and they pass or fail
together (as in the Testing and TypeScript plans).

- [ ] **Failing tests first:**
  - `tokens.test.ts`: add `describe('nestjs track colour')` expecting light `#6f8a1f` and dark `#bfd35e` for
    `--track-nestjs`; add `'nestjs'` to the `tracks` list of the contrast test.
  - `Icon.test.tsx`: `<Icon name="cat" />` renders an `svg`.
  - `accent.test.ts`: raise `toBeGreaterThanOrEqual(7)` to `8`. It then fails until `_track.yaml` exists, and the
    per-folder test fails until the icon and token exist.
  - `content-lint.test.ts`: add `'nestjs/request-pipeline/x.mdx'` to the `it.each` list (2 fences of 25 lines
    allowed), and in the Flow test expect `lessonLimitProblems('nestjs/nest-core/x.mdx', two(flow, '<Scene />'))` to
    match `/step 2 "Use state" has no <Flow>/`.
- [ ] **Then make them pass:**
  - `tokens.css`: light `--track-nestjs: #6f8a1f;` after `--track-typescript`, `--track-text-nestjs: #546a14;` after
    `--track-text-typescript`; dark both `#bfd35e` in the same places.
  - `Icon.tsx`: import `Cat`, add `cat: Cat`.
  - `accent.ts`: `nestjs: 'cat'`.
  - `lesson-limits.ts`: the regex becomes
    `/^(frameworks|system-design|testing|typescript|nestjs)[\\/]|[\\/]design-patterns[\\/]/`; the doc comment on
    line 14 adds NestJS.
  - `content/nestjs/_track.yaml` as in "Track file".
- [ ] **Docs:** `README.md` line 3 "seven tracks" → "eight tracks", plus a bullet after Testing:
  `- **NestJS**: the shop API rebuilt in NestJS: modules and DI, the request pipeline, data, auth, testing and production`.
  `docs/authoring.md`: line 12 adds `nestjs`; line 377 ("The Testing and TypeScript tracks, like …") adds NestJS;
  line 524 adds "(the NestJS track rebuilds the same API)"; the code-language table (lines 530-538) gains the row
  `| NestJS | ts (Nest), bash (CLI), json, http, text (Dockerfile, folder trees) |`; checklist line 631 adds NestJS.
  `CLAUDE.md` (if confirmed): line 4 "Seven tracks (…, Testing)" → "Eight tracks (…, Testing, NestJS)"; the Rules
  line on Flows adds NestJS ("…, Testing, TypeScript and NestJS use a `<Flow>` on every step"); the running-examples
  line adds "; NestJS rebuilds the Backend shop API".
- [ ] **Test:** `npx vitest run src/styles src/ui src/app src/content-index`; `npx tsc -b --noEmit`; `npm run lint`;
  `npx vite build --outDir node_modules/.cache/nest-1 --emptyOutDir` (a track with four empty modules builds and
  shows "coming soon").

### Tasks 2-9: Lessons (`lesson-writer`; all depend on Task 1; independent of each other, no shared files)

Each writer reads `CLAUDE.md`, `docs/authoring.md`, this plan's shared reference (shop facts, Nest facts, Flow and MDX
rules, overlap headings), its template, and the `##` headings of every lesson it links as overlap. It writes each
lesson to its outline: same slug, title, order, group, level and summary; 9 steps as listed; a learn list of 4-6 items;
a `<Flow>` in every step; code where the outline says **Code** (at most 2 blocks per step, 25 lines, 80 characters
per line). Every API name in code and prose comes from the Nest facts table. Writers do not install packages and do
not create files outside their own lessons.

| Task | Files (`content/nestjs/…`) | Template | Advanced |
|---|---|---|---|
| 2 | `nest-core/why-nestjs`, `cli-project`, `modules`, `controllers-routing` | `backend/design-patterns/dp-dependency-injection.mdx` | 0 |
| 3 | `nest-core/providers-di`, `custom-providers`, `scopes-lifecycle`, `dynamic-modules` | `backend/design-patterns/dp-dependency-injection.mdx` | 2 |
| 4 | `request-pipeline/request-lifecycle`, `middleware`, `guards`, `interceptors` | `backend/design-patterns/dp-chain-middleware.mdx` | 0 |
| 5 | `request-pipeline/custom-decorators`, `pipes`, `validation-dtos`, `exception-filters` | `backend/design-patterns/dp-chain-middleware.mdx` | 1 |
| 6 | `data-auth/configuration`, `typeorm-entities`, `relations-transactions` | `backend/design-patterns/dp-dependency-injection.mdx` | 1 |
| 7 | `data-auth/authentication-jwt`, `authorization-roles`; `testing-production/unit-testing`, `e2e-testing` | `dp-dependency-injection.mdx` (auth), `testing/automation-testing/api-testing.mdx` (tests) | 0 |
| 8 | `testing-production/openapi`, `caching`, `events-queues` | `backend/design-patterns/dp-dependency-injection.mdx` | 0 |
| 9 | `testing-production/websockets`, `microservices`, `security-essentials`, `production-ready` | `backend/design-patterns/dp-dependency-injection.mdx` | 1 |

**Test per task:**
- `npx vitest run src/content-index` (Flow on every step, code limits, StepMeta, learn step numbers, groups);
- `node scripts/check-flows.mjs <the task's files>` reports nothing;
- `npx vite build --outDir node_modules/.cache/nest-<task> --emptyOutDir`;
- in each file the number of `<Flow` equals the number of `^## ` lines, and there is no `<Scene`;
- every `](#/…)` link points at an existing slug (`ls content/*/*/<slug>.mdx`) or at a slug in this plan.

**Waves (5 agents at most):** Task 1 first. Wave A: Tasks 2-6. Wave B: Tasks 7-9. Before Wave B, the orchestrator
reads `guards` from Task 4 (decorators in prose, Flows that show the pipeline, code accuracy against the facts sheet)
and passes any style fixes into the Wave B prompts. Then Verification and the `reviewer`.

## Verification (after all tasks, one `tester` agent)

```bash
npm test
npx tsc -b --noEmit
npm run lint
npm run check:flows
npx vite build --outDir node_modules/.cache/nest-final --emptyOutDir   # never npm run build for agents
```

Plus: `ls content/nestjs/*/*.mdx | wc -l` gives 30; `grep -c "^group:" content/nestjs/*/*.mdx` gives 1 for each
file; `grep -L "status: ready" content/nestjs/*/*.mdx` prints nothing; `grep -l "level: advanced"
content/nestjs/*/*.mdx | wc -l` gives 5.

Manual check in `npm run dev` (orchestrator): the home page shows eight track cards with NestJS last, olive with the
cat icon, distinct from TypeScript's ochre and Generic CS's green in both themes; the sidebar icon and the track page;
the 4 modules show their groups in the order above. Open `why-nestjs`, `request-lifecycle`, `validation-dtos` and
`relations-transactions`: every Flow plays, loops and steps; `ts`/`bash`/`json` blocks highlight; decorators and
generics in prose render as code, not broken text. Light and dark themes, 1280px and 390px wide (the home grid with
eight cards).

## Risks

- **API accuracy without a compiler.** Writers cannot type-check Nest code in this repo. A wrong import, option name
  or decorator signature would teach a bug. The facts table is the single source. The reviewer greps every
  `@[A-Z]\w+\(` decorator and every `Module.\w+(` call in `content/nestjs` and checks each against it. Most likely to
  drift: `Reflector.createDecorator` usage, `ConfigurableModuleBuilder`, cache TTL units (ms), throttler options,
  BullMQ `WorkerHost`, and the `APP_GUARD` + `overrideGuard` limit.
- **Version drift.** Nest 11 is the target, but a Nest 12 may exist by now. The reviewer greps for `Nest 1[0-9]`,
  `NestJS 1[0-9]` and `Express 5`, and each hit must match the facts sheet. Version claims appear only in `why-nestjs`
  and `cli-project`.
- **Duplication with the Backend track.** DI, middleware chains, validation, JWT and caching are already taught
  there. The reviewer compares `providers-di`, `middleware`, `validation-dtos`, `authentication-jwt` and `caching`
  against the overlap headings. A step that re-teaches the concept instead of the Nest mechanism is cut to a link.
- **Shop drift.** Statuses (`'pending'`, not `'new'`), cents, Mug/Cap/Tote ids, order 42 = 2800 cents and the user
  emails recur in 30 files. The reviewer greps for `'new'`, `price:` (vs `priceCents`), `PENDING` and `$`-prices in
  code.
- **MDX traps specific to Nest.** Prose like `{ provide: PAYMENTS }`, `Repository<Product>` and `() => User` breaks
  MDX outside backticks. A `// comment` line directly above `export class` in a fence trips the comment test. The
  content tests and the build catch most of these.
- **Flows for structural ideas.** Modules, scopes and decorators tempt writers to draw one pulsing box. The convention
  (injection as `data` hops, pipeline stages as zones, exceptions as `error` hops, `tag` for scope or state) gives
  each step a real sequence. The reviewer skims Task 3's lessons for Flows that carry no information.
- **Colour choice.** Olive is not the Nest brand colour (Open question 3). The contrast test covers accessibility. The
  manual check covers how it sits next to TypeScript's ochre.
- **Home layout with eight cards.** It is covered by the manual check. A bad wrap is a follow-up `style(…)` fix.
- **CLAUDE.md edits** need the user's confirmation (Open question 1).
