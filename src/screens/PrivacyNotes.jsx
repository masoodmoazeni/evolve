import { Link } from 'react-router-dom';
import { Card, Icon } from '../ui.jsx';
import './Privacy.css';

// نشان کوچک «فقط محلی»؛ در Settings و Privacy (نه در تب‌های اصلی) نمایش داده می‌شود
export function LocalBadge() {
  return (
    <span className="local-badge" role="status">
      <Icon name="lock" size={16} />
      فقط محلی · بدون سرور · آفلاین هم کار می‌کند
    </span>
  );
}

export function RetentionPolicy() {
  return (
    <Card>
      <span className="lbl">سیاست نگه‌داری داده</span>
      <p className="s">همهٔ ثبت‌هایت (عادت‌ها، هدف‌ها، کارها، تمرکز، یادداشت‌ها، حال و مرورها) تا وقتی خودت حذفشان نکنی روی همین گوشی می‌مانند. هیچ پاک‌سازی خودکاری وجود ندارد.</p>
      <p className="xs">چون داده فقط روی دستگاه است، گاهی از «خروجی» فایل پشتیبان بگیر.</p>
    </Card>
  );
}

export function DataLossNote() {
  return (
    <Card kind="sand">
      <h3>پشتیبان‌گیری با خودت است</h3>
      <p className="s">داده‌هایت فقط روی همین دستگاه می‌ماند و ما نسخهٔ دیگری نداریم. پاک‌کردن اطلاعات مرورگر، حذف اپ یا خراب شدن دستگاه می‌تواند داده‌ها را از بین ببرد.</p>
      <p className="xs">گرفتن خروجی JSON را گاهی تکرار کن و فایل را جای امنی نگه دار (مثلاً فضای ابری شخصی یا ایمیل به خودت).</p>
      <Link className="btn sm s2" to="/privacy/export">گرفتن خروجی همین حالا</Link>
    </Card>
  );
}
