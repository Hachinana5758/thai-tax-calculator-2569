import {
  BookOpen,
  CalendarClock,
  CheckCircle2,
  FileText,
  Leaf,
  Scale,
  Shield,
  Sun,
} from 'lucide-react';
import { FILING_DEADLINES_2569, TAX_YEAR_BE } from '../constants/taxRules2569';

export function TaxGuide() {
  return (
    <div className="space-y-6">
      {/* Intro Banner */}
      <section className="fintech-card overflow-hidden">
        <div className="bg-gradient-to-r from-brand to-accent px-6 py-6 text-white">
          <div className="flex items-center gap-3">
            <BookOpen className="h-7 w-7 shrink-0" />
            <div>
              <h2 className="text-2xl font-bold">คู่มือภาษีเงินได้บุคคลธรรมดา ปีภาษี {TAX_YEAR_BE}</h2>
              <p className="mt-1 text-white/90">
                สรุปกฎใหม่ล่าสุดที่สำคัญ เปรียบเทียบ ภ.ง.ด.91 vs 90 กฎวิธีที่ 2 และกำหนดยื่นแบบต้นปี 2570
              </p>
            </div>
          </div>
        </div>

        {/* Filing Deadlines */}
        <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 sm:p-6">
          <div className="flex items-start gap-3.5 rounded-2xl border border-border-subtle bg-surface-muted/50 p-4">
            <CalendarClock className="mt-0.5 h-6 w-6 shrink-0 text-ink-secondary" />
            <div>
              <p className="text-sm font-semibold text-ink-secondary">ยื่นแบบกระดาษที่สำนักงานสรรพากร</p>
              <p className="mt-1 text-xl font-bold text-ink">
                ถึงวันที่ {FILING_DEADLINES_2569.paperEnd}
              </p>
              <p className="text-sm text-ink-muted">เริ่มยื่นได้ตั้งแต่ {FILING_DEADLINES_2569.paperStart}</p>
            </div>
          </div>
          <div className="flex items-start gap-3.5 rounded-2xl border border-emerald-border bg-emerald-soft p-4">
            <CalendarClock className="mt-0.5 h-6 w-6 shrink-0 text-emerald-dark" />
            <div>
              <p className="text-sm font-semibold text-emerald-dark">
                ยื่นออนไลน์ (e-Filing) — แนะนำ
              </p>
              <p className="mt-1 text-xl font-bold text-emerald-dark">
                ถึงวันที่ {FILING_DEADLINES_2569.eFilingEnd}
              </p>
              <p className="text-sm text-emerald-dark/80">
                ได้เวลาขยายเพิ่ม 8 วัน และมักได้รับคืนภาษีเร็วกว่า
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2569 Key Updates */}
      <section aria-labelledby="guide-updates-heading">
        <h3 id="guide-updates-heading" className="mb-3 text-xl font-bold text-ink">
          อัปเดตสำคัญประจำปีภาษี {TAX_YEAR_BE} (2026)
        </h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <article className="fintech-card p-5">
            <div className="flex items-center gap-2.5 text-brand">
              <Shield className="h-5 w-5" />
              <h4 className="text-lg font-bold text-ink">ประกันสังคมปรับเพดานใหม่ 10,500 บาท</h4>
            </div>
            <p className="mt-2 text-[15px] text-ink-secondary leading-relaxed">
              มาตรา 33 ปรับฐานค่าจ้างสูงสุดเป็น <strong className="text-ink">17,500 บาท/เดือน</strong>{' '}
              หัก 5% = <strong className="text-ink">875 บาท/เดือน</strong> รวมลดหย่อนได้สูงสุด{' '}
              <strong className="text-brand">10,500 บาท/ปี</strong> (ส่วนมาตรา 39 สูงสุด 5,184 บาท/ปี)
            </p>
          </article>

          <article className="fintech-card p-5">
            <div className="flex items-center gap-2.5 text-amber-dark">
              <Sun className="h-5 w-5" />
              <h4 className="text-lg font-bold text-ink">Solar Rooftop สูงสุด 200,000 บาท</h4>
            </div>
            <p className="mt-2 text-[15px] text-ink-secondary leading-relaxed">
              สำหรับที่อยู่อาศัยระบบ <strong className="text-ink">On-Grid ไม่เกิน 10 kWp</strong>{' '}
              หักลดหย่อนตามจริงสูงสุด <strong className="text-brand">200,000 บาท</strong>{' '}
              ต้องมีใบกำกับภาษี <strong className="text-ink">e-Tax Invoice</strong> ตรงชื่อผู้ใช้ไฟฟ้า
              และไม่สามารถใช้ร่วมกับโครงการเงินอุดหนุน 75,000 บาท
            </p>
          </article>

          <article className="fintech-card p-5">
            <div className="flex items-center gap-2.5 text-emerald-dark">
              <Leaf className="h-5 w-5" />
              <h4 className="text-lg font-bold text-ink">Thai ESG / Thai ESGX (300k + 50k)</h4>
            </div>
            <p className="mt-2 text-[15px] text-ink-secondary leading-relaxed">
              <strong className="text-ink">ซื้อใหม่ปี 2569:</strong> ลดหย่อน 30% ของเงินได้ สูงสุด{' '}
              <strong className="text-emerald-dark">300,000 บาท</strong> (แยกจากวงเงินเกษียณ 500,000) •{' '}
              <strong className="text-ink">ESGX สับเปลี่ยน LTF:</strong> เฉพาะหน่วยที่สับเปลี่ยนไว้ในปี 2568
              ลดหย่อนได้อีก <strong className="text-emerald-dark">50,000 บาท/ปี</strong> (ปี 2569–2572)
            </p>
          </article>

          <article className="fintech-card p-5">
            <div className="flex items-center gap-2.5 text-accent-hover">
              <CheckCircle2 className="h-5 w-5" />
              <h4 className="text-lg font-bold text-ink">e-Donation บังคับใช้เต็มรูปแบบ</h4>
            </div>
            <p className="mt-2 text-[15px] text-ink-secondary leading-relaxed">
              ตั้งแต่ <strong className="text-ink">1 มกราคม 2569</strong> การบริจาคให้วัด มูลนิธิ
              สถานศึกษา และโรงพยาบาลรัฐ ต้องผ่านระบบ <strong className="text-ink">e-Donation</strong>{' '}
              เท่านั้น (การศึกษา/กีฬา/รพ.รัฐ 2 เท่า, ทั่วไป 1 เท่า รวมไม่เกิน 10% หลังหักลดหย่อนอื่น)
              รวมถึงการบริจาคพรรคการเมืองสูงสุด 10,000 บาท
            </p>
          </article>
        </div>
      </section>

      {/* PND 91 vs PND 90 + Method 2 + Annuity Overflow */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="fintech-card p-5 sm:p-6">
          <div className="flex items-center gap-2.5">
            <FileText className="h-5 w-5 text-brand" />
            <h3 className="text-lg font-bold text-ink">ภ.ง.ด.91 vs ภ.ง.ด.90 ต่างกันอย่างไร?</h3>
          </div>
          <div className="mt-4 space-y-3 text-[15px]">
            <div className="rounded-xl border border-emerald-border bg-emerald-soft p-3.5">
              <p className="font-bold text-emerald-dark">ภ.ง.ด.91 — มนุษย์เงินเดือนล้วน</p>
              <p className="mt-1 text-ink-secondary">
                ใช้เมื่อมีรายได้เฉพาะเงินเดือน ค่าจ้าง และโบนัสตามมาตรา 40(1) เพียงอย่างเดียว
              </p>
            </div>
            <div className="rounded-xl border border-accent-border bg-accent-soft p-3.5">
              <p className="font-bold text-accent-hover">ภ.ง.ด.90 — มีรายได้หลายทาง</p>
              <p className="mt-1 text-ink-secondary">
                ใช้เมื่อมีรายได้อื่นนอกจาก 40(1) เช่น ฟรีแลนซ์ 40(2), ค่าลิขสิทธิ์ 40(3),
                ปันผล/ดอกเบี้ย 40(4), ค่าเช่า 40(5), วิชาชีพอิสระ 40(6), รับเหมา 40(7) หรือธุรกิจ 40(8)
              </p>
            </div>
          </div>

          <h4 className="mt-5 text-base font-bold text-ink">กฎเติมเต็มประกันบำนาญ (Annuity Overflow)</h4>
          <p className="mt-1.5 text-[15px] text-ink-secondary leading-relaxed">
            หากเบี้ยประกันชีวิต + ประกันสุขภาพรวมกันยังไม่ถึง 100,000 บาท
            สามารถนำเบี้ยประกันบำนาญมาเติมเต็มส่วนที่ขาดได้ก่อน แล้วส่วนที่เหลือค่อยนำไปคำนวณเพดาน
            15% (ไม่เกิน 200,000 บาท) ภายใต้วงเงินเกษียณรวม 500,000 บาท
          </p>
        </section>

        <section className="fintech-card p-5 sm:p-6">
          <div className="flex items-center gap-2.5">
            <Scale className="h-5 w-5 text-accent-hover" />
            <h3 className="text-lg font-bold text-ink">วิธีที่ 2 (เหมา 0.5%) คืออะไร?</h3>
          </div>
          <p className="mt-3 text-[15px] text-ink-secondary leading-relaxed">
            ผู้ที่มีรายได้นอกจาก 40(1) ตั้งแต่ <strong className="text-ink">120,000 บาทขึ้นไป</strong>{' '}
            ต้องคำนวณภาษีเปรียบเทียบอีกหนึ่งวิธี คือ{' '}
            <strong className="text-brand">รายได้นอกจาก 40(1) × 0.5%</strong>{' '}
            และเสียภาษีตามวิธีที่ให้จำนวนเงินสูงกว่า
          </p>
          <div className="mt-4 space-y-2.5 rounded-2xl border border-border-subtle bg-surface-muted/60 p-4 text-sm">
            <p className="font-bold text-ink">ตัวอย่างการยกเว้นและเข้าเกณฑ์</p>
            <p className="text-ink-secondary">
              • รายได้ขายของออนไลน์ 1,000,000 บาท → 0.5% = 5,000 บาท{' '}
              <strong className="text-emerald-dark">(ได้รับยกเว้น เพราะไม่เกิน 5,000 บาท)</strong>
            </p>
            <p className="text-ink-secondary">
              • รายได้ขายของออนไลน์ 1,200,000 บาท → 0.5% = 6,000 บาท{' '}
              <strong className="text-accent-hover">
                (เกิน 5,000 บาท หากภาษีวิธีที่ 1 ต่ำกว่า 6,000 บาท ต้องจ่าย 6,000 บาท)
              </strong>
            </p>
          </div>
          <p className="mt-4 text-sm text-ink-muted">
            หมายเหตุ: เครื่องมือนี้ใช้เพื่อการวางแผนและประมาณการเบื้องต้น
            กรุณาตรวจสอบข้อมูลและสิทธิลดหย่อนล่าสุดกับกรมสรรพากร (rd.go.th) ก่อนยื่นแบบจริง
          </p>
        </section>
      </div>
    </div>
  );
}
