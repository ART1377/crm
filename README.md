# CRM

سامانه‌ی مدیریت ارتباط با مشتری (CRM) بر پایه‌ی Next.js، TypeScript، Prisma و PostgreSQL.

## ابزارهای موردنیاز

- Node.js نسخه‌ی ۲۰٫۹ یا بالاتر
- pnpm نسخه‌ی `12.30.1` (نسخه در `package.json` ثابت شده است)
- PostgreSQL و متغیرهای محیطی موردنیاز پروژه

این مخزن فقط از **pnpm** برای نصب وابستگی‌ها و اجرای اسکریپت‌ها استفاده می‌کند. فایل `package-lock.json` عمداً نگهداری نمی‌شود؛ مرجع قطعی وابستگی‌ها `pnpm-lock.yaml` است.

## راه‌اندازی

ابتدا pnpm را روی سیستم فعال/نصب کن و سپس در ریشه‌ی پروژه اجرا کن:

```bash
pnpm install
```

در اولین نصب با pnpm 12.30.1 ممکن است اطلاعات نسخه‌ی package manager به ابتدای `pnpm-lock.yaml` اضافه شود؛ در صورت تغییر، lockfile به‌روزشده را نگه دار و همراه کد ثبت کن. در CI و نصب‌های تکرارپذیر پس از ثبت lockfile از این دستور استفاده کن:

```bash
pnpm install --frozen-lockfile
```

فایل `.env.example` فقط الگوی نام متغیرها را دارد. آن را فقط در صورتی به `.env` کپی کن که فایل `.env` واقعی خودت را از قبل نداری؛ مقادیر واقعی اتصال دیتابیس و کلیدهای API را در فایل محلی خودت قرار بده. فایل `.env` و پشتیبان دیتابیس نباید در ZIP، Git یا مخزن عمومی قرار بگیرند.

## اجرای توسعه

```bash
pnpm dev
```

برنامه به‌صورت پیش‌فرض در [http://localhost:3000](http://localhost:3000) اجرا می‌شود.

## فرمان‌های اصلی

```bash
pnpm build
pnpm start
pnpm lint
pnpm format
pnpm format:check
pnpm test:commission
pnpm fonts:install
```

## دیتابیس و Prisma

پیش از هر Migration روی دیتابیس اصلی، حتماً نسخه‌ی پشتیبان بگیر و مطمئن شو `DATABASE_URL` به دیتابیس موردنظر اشاره می‌کند. برای نمونه:

```bash
pg_dump "$DATABASE_URL" -Fc -f crm-backup.dump
```

برای اعمال Migrationهای ثبت‌شده و تولید Prisma Client:

```bash
pnpm db:migrate:deploy
pnpm db:generate
```

`pnpm db:migrate` برای ساخت Migration در محیط توسعه است. از `pnpm db:push` برای اعمال تغییرات روی دیتابیس اصلی استفاده نکن؛ تغییرات ساختاری باید از مسیر Migration بررسی‌شده اعمال شوند.

## ماژول پیش‌فاکتور

جزئیات ساختار داده، انتقال اطلاعات قدیمی مرورگر و ارتباط این ماژول با CRM در فایل `PREINVOICE_MODULE.md` توضیح داده شده است.
