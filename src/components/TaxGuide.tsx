import {
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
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
              เท่านั้น (แยกเพดานตามลำดับ: 2 เท่าไม่เกิน 10% ของเงินได้ก่อนบริจาค จากนั้นทั่วไปไม่เกิน 10% ของเงินได้ที่เหลือ)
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

      {/* Expandable Formula Verification & Calculation Scope (12 items) */}
      <section className="fintech-card overflow-hidden p-5 sm:p-6" aria-labelledby="formula-audit-heading">
        <div className="mb-4">
          <h3 id="formula-audit-heading" className="text-xl font-bold text-ink">
            ผลตรวจสูตรและขอบเขตการคำนวณ • 27 ธ.ค. 2569
          </h3>
          <p className="mt-1 text-sm text-ink-secondary">
            ใช้ประมาณการสำหรับบุคคลธรรมดา ตรวจประกาศและแบบปี 2569 ก่อนยื่นจริง โดยเฉพาะรายการที่อ้างอิงแบบปี 2568
          </p>
        </div>

        <div className="divide-y divide-border-subtle border-y border-border-subtle">
          {FORMULA_AUDIT_ITEMS.map((item) => (
            <details
              key={item.title}
              className="group py-3.5"
              open={item.defaultOpen}
            >
              <summary className="flex cursor-pointer list-none items-center gap-2.5 text-[15px] font-bold text-ink transition hover:text-brand">
                <span
                  aria-hidden="true"
                  className="inline-block text-xs text-ink-secondary transition-transform group-open:rotate-90"
                >
                  ▶
                </span>
                <span>{item.title}</span>
              </summary>
              <div className="mt-2 pl-5 text-sm leading-relaxed text-ink-secondary">
                <p>{item.detail}</p>
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1 font-semibold text-brand underline decoration-brand/40 underline-offset-4 transition hover:text-brand-hover"
                >
                  <span>เปิดเอกสารอ้างอิง</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}

const FORMULA_AUDIT_ITEMS: {
  title: string;
  detail: string;
  url: string;
  defaultOpen?: boolean;
}[] = [
  {
    title: 'รายได้ 40(1)–(2)',
    detail:
      'เงินเดือน โบนัส 40(1) และค่าจ้าง/ค่านายหน้า 40(2) รวมกันหักค่าใช้จ่ายเหมาได้ 50% แต่รวมกันทุกแหล่งไม่เกิน 100,000 บาท',
    url: 'https://www.rd.go.th/5937.html',
  },
  {
    title: 'สิทธิ 40(3)',
    detail:
      'ค่าลิขสิทธิ์ กู๊ดวิลล์ และสิทธิอย่างอื่น หักค่าใช้จ่ายเหมา 50% รวมทุกแหล่ง 40(3) ไม่เกิน 100,000 บาท แยกจากเพดาน 40(1)–(2) หรือเลือกหักตามจริงได้ (เงินรายปีจากพินัยกรรม/คำพิพากษาหักไม่ได้)',
    url: 'https://www.rd.go.th/2375.html',
  },
  {
    title: 'รายได้ 40(4)–(8)',
    detail:
      '40(4) หักค่าใช้จ่ายไม่ได้, 40(5) ค่าเช่าหักเหมา 10%–30% ตามทรัพย์สิน, 40(6) วิชาชีพอิสระ 60% (การแพทย์/ประณีตศิลปกรรม) หรือ 30% (อื่น ๆ), 40(7) เหมา 60%, และ 40(8) ตั้งค่าเริ่มต้นเป็นหักตามจริงเพื่อลดความเสี่ยงจากการเลือกเหมา 60% โดยไม่มีสิทธิ',
    url: 'https://www.rd.go.th/fileadmin/user_upload/callcenter/Q_A___Easy_Tax/Taxdeduct69.pdf',
  },
  {
    title: 'ภาษีสองวิธี',
    detail:
      'หากมีเงินได้นอกจาก 40(1) ตั้งแต่ 120,000 บาทขึ้นไป ระบบจะคำนวณวิธีที่ 2 (0.5% ของเงินได้นอกจาก 40(1)) หากผลมากกว่า 5,000 บาทและสูงกว่าวิธีที่ 1 จะใช้ยอดวิธีที่ 2 เป็นภาษีที่ต้องชำระ',
    url: 'https://www.rd.go.th/5937.html',
  },
  {
    title: 'ครอบครัว ประกัน บ้าน และเกษียณ',
    detail:
      'ส่วนตัว 60,000 บาท, คู่สมรสไม่มีรายได้ 60,000 บาท, บุตร 30,000/60,000 บาท, บิดามารดา 60+ คนละ 30,000 บาท (รายได้ไม่เกิน 30,000/ปี และไม่ซ้ำกับพี่น้อง), ประกันชีวิต+สุขภาพรวม ≤ 100,000 บาท (โยกบำนาญเติมส่วนว่างได้), และกลุ่มเกษียณรวมไม่เกิน 500,000 บาท',
    url: 'https://www.rd.go.th/fileadmin/tax_pdf/pit/2569/Ins94_160669.pdf',
  },
  {
    title: 'ประกันสังคม',
    detail:
      'ปี 2569 ผู้ประกันตนมาตรา 33 ปรับฐานค่าจ้างสูงสุดเป็น 17,500 บาท/เดือน (หัก 5% = 875 บาท/เดือน) รวมทั้งปีสูงสุด 10,500 บาท ควรกรอกตามยอดจ่ายจริงที่ปรากฏบนสลิปหรือใบ 50 ทวิ',
    url: 'https://www.sso.go.th/wpr/main/service/%E0%B8%81%E0%B8%AD%E0%B8%87%E0%B8%97%E0%B8%B8%E0%B8%99%E0%B8%9B%E0%B8%A3%E0%B8%B0%E0%B8%81%E0%B8%B1%E0%B8%99%E0%B8%AA%E0%B8%B1%E0%B8%87%E0%B8%84%E0%B8%A1_detail_detail_1_125_690/605_605',
  },
  {
    title: 'Thai ESG และ Thai ESGX',
    detail:
      'ซื้อใหม่ปี 2569 รวมกันไม่เกิน 30% ของเงินได้ สูงสุด 300,000 บาท (แยกจากกลุ่มเกษียณ 500,000 บาท) ส่วน Thai ESGX จากการสับเปลี่ยน LTF ปี 2568 คิดเฉพาะส่วนเกิน 300,000 บาท หารแบ่ง 4 ปี (ปี 2569–2572) สูงสุดปีละ 50,000 บาท',
    url: 'https://www.sec.or.th/TH/Pages/KnowledgeCapitalMarket/Knowledge-CapitalMarket-THAIESGX.aspx',
  },
  {
    title: 'โซลาร์',
    detail:
      'ค่าติดตั้ง Solar Rooftop ระบบ On-Grid ไม่เกิน 10 kWp บนที่อยู่อาศัย ลดหย่อนตามจริงสูงสุด 200,000 บาท ต้องเชื่อมต่อระบบไฟฟ้าสำเร็จ มีใบกำกับภาษีอิเล็กทรอนิกส์ (e-Tax Invoice) เต็มรูป และใช้สิทธิได้ 1 ระบบต่อคน (ตรวจสิทธิซ้ำซ้อนก่อนยื่น)',
    url: 'https://www.rd.go.th/fileadmin/tax_pdf/pit/2569/Ins94_160669.pdf',
  },
  {
    title: 'เครดิตปันผลไทย',
    detail:
      'รองรับการประมาณการเครดิตภาษีเงินปันผลมาตรา 47 ทวิ แล้ว (คำนวณ Gross-up และเครดิตภาษีตามอัตราภาษีนิติบุคคลที่เลือก เช่น 20%) อย่างไรก็ตาม หากมีเงินปันผลหลายอัตราหรือหลายบริษัท ควรตรวจสอบด้วยไฟล์ TSD หรือระบบ e-Filing ของกรมสรรพากรประกอบก่อนยื่นจริง',
    url: 'https://www.rd.go.th/3307.html',
  },
  {
    title: 'เงินได้ต่างประเทศ',
    detail:
      'รองรับการกรอกเงินได้ต่างประเทศที่นำเข้าประเทศไทยในปีภาษี 2569 เพื่อประมาณการรวมกับเงินได้พึงประเมินและวิธีที่ 2 แล้ว อย่างไรก็ตาม กรุณาตรวจสอบเงื่อนไขถิ่นที่อยู่ทางภาษีในปีที่เกิดเงินได้และแยกเงินต้นออกด้วยตนเองก่อนนำยอดมากรอก และตรวจสอบประกาศกรมสรรพากรล่าสุดก่อนยื่นจริง',
    url: 'https://www.rd.go.th/fileadmin/download/news/question_p161_162.pdf',
    defaultOpen: true,
  },
  {
    title: 'เครดิตต่างประเทศ',
    detail:
      'รองรับการประมาณการเครดิตภาษีต่างประเทศเบื้องต้นตามหลักไม่เกินภาษีไทยส่วนที่เกิดจากเงินได้ต่างประเทศ (pro-rata share) โดยสิทธิจริงต้องตรวจสอบเงื่อนไขอนุสัญญาภาษีซ้อน (DTA) รายประเทศและหลักฐานการชำระภาษีต่างประเทศก่อนยื่นจริงในระบบ e-Filing',
    url: 'https://www.rd.go.th/fileadmin/user_upload/porphor/GuideTaxFromAbroad_TH.pdf',
  },
  {
    title: 'เงินบริจาค',
    detail:
      'แก้การรวมเพดานแล้ว ตัวอย่าง ฐาน 500,000 บาท บริจาคเข้าเกณฑ์สองเท่า 30,000 บาท หักได้ 50,000 บาท จากนั้นบริจาคทั่วไป 60,000 บาท หักได้อีก 45,000 บาท รวม 95,000 บาท (ตามลำดับ: 2 เท่า ≤ 10% ของเงินได้ก่อนบริจาค แล้วทั่วไป ≤ 10% ของส่วนที่เหลือ)',
    url: 'https://www.rd.go.th/fileadmin/tax_pdf/pit/2568/Ins90_241268.pdf',
    defaultOpen: true,
  },
];

