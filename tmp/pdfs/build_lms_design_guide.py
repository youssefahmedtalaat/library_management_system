from pathlib import Path
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
from reportlab.lib.colors import HexColor
from pypdf import PdfReader, PdfWriter

ROOT = Path.cwd()
TMP = ROOT / 'tmp/pdfs'
OUT = ROOT / 'output/pdf/library-management-system-ui-design-and-color-principles-ar.pdf'
HTML = TMP / 'library-management-system-ui-design-and-color-principles-ar.html'
CSS = r'''
@page { size: A4; margin: 12mm 15mm 11mm 15mm; }
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; }
body { font-family: 'Noto Sans Arabic', 'Amiri', sans-serif; direction: rtl; text-align: right; color: #252522; font-size: 9.1pt; line-height: 1.4; }
.page-break { page-break-before: always; break-before: page; font-size: 1pt; line-height: 1pt; margin: 0; padding: 0; }
.brand { border-bottom: .6pt solid #DCD6CC; padding-bottom: 2.5mm; margin-bottom: 5mm; color: #706B63; font-size: 7.2pt; }
.brand strong { color: #242422; }
.kicker { color: #9B742E; font-size: 7.7pt; font-weight: bold; letter-spacing: .5pt; margin: 0 0 2mm; }
h1 { font-size: 27pt; line-height: 1.18; color: #222321; margin: 0 0 3mm; }
h2 { font-size: 19pt; line-height: 1.22; color: #222321; margin: 0 0 2mm; }
h3 { font-size: 10.5pt; line-height: 1.28; color: #302E2B; margin: 3.6mm 0 1.4mm; page-break-after: avoid; }
p { margin: 0 0 2mm; }
.subtitle { color: #6C675F; font-size: 10pt; line-height: 1.5; }
.lead { color: #625D55; font-size: 9pt; }
.small { font-size: 8.1pt; line-height: 1.42; }
.tiny { font-size: 7.1pt; line-height: 1.35; }
.ltr { direction: ltr; unicode-bidi: embed; text-align: left; font-family: Arial,sans-serif; }
.meta { color: #7D776E; font-size: 6.8pt; }
.cover-grid { width: 100%; border-collapse: collapse; margin: 4mm 0 5mm; table-layout: fixed; }
.cover-grid td { width: 50%; background: #F0E9DC; border: 2px solid #F8F6F1; padding: 3.2mm; vertical-align: middle; }
.cover-grid strong { display: block; color: #34312B; margin-bottom: .8mm; font-size: 8.8pt; }
.dark-callout { background: #252522; color: #F8F6F1; padding: 4mm 4.5mm; margin: 4mm 0; }
.dark-callout strong { display: block; color: #E2B951; margin-bottom: 1.2mm; font-size: 9.2pt; }
.dark-callout p { margin: 0; color: #F8F6F1; }
.warm-callout { background: #F0E9DC; border-right: 3px solid #C6A24A; padding: 3mm 3.5mm; margin: 3mm 0; }
.warm-callout strong { color: #38342D; }
table.cards { width: 100%; border-collapse: separate; border-spacing: 2mm; table-layout: fixed; margin: 3mm -2mm 0; }
table.cards td { width: 33.33%; background: #FFFDF9; border: .8pt solid #E3DDD3; border-right: 2.5pt solid #C6A24A; border-radius: 2mm; padding: 3mm 3mm; vertical-align: top; }
.card-title { font-weight: bold; color: #302D28; display: block; margin-bottom: 1.3mm; font-size: 8.6pt; }
.card-body { color: #5D5851; font-size: 7.8pt; line-height: 1.4; }
.rule { background: #FFFDF9; border-right: 3px solid #C6A24A; padding: 3mm 3.5mm; margin: 4mm 0 2mm; font-size: 8.2pt; }
table.swatches { width: 100%; border-collapse: collapse; table-layout: fixed; margin: 5mm 0 4mm; }
table.swatches td { width: 25%; background: #FFFDF9; border: .8pt solid #E3DDD3; padding: 2.4mm; vertical-align: top; text-align: right; }
table.swatches tr.color-row td { height: 16mm; padding: 0; }
.swatch { height: 15mm; border-radius: 1.5mm; border: .6pt solid rgba(0,0,0,.1); margin-bottom: 2mm; }
.swatch-name { font-weight: bold; color: #302D28; font-size: 8pt; display: block; }
.hex { color: #777168; font-size: 6.7pt; direction: ltr; unicode-bidi: embed; text-align: right; display: block; font-family: Arial,sans-serif; margin: .5mm 0 1.4mm; }
.swatch-note { color: #625D55; font-size: 7.1pt; line-height: 1.35; }
.footer { border-top: .5pt solid #DCD6CC; margin-top: 5mm; padding-top: 1.5mm; color: #777168; font-size: 6.8pt; }
.footer table { width: 100%; border-collapse: collapse; }
.footer td:last-child { text-align: left; direction: ltr; }
'''

page1 = '''
<div class="brand"><strong>المكتبة | LMS</strong><span style="float:left">دليل بصري بسيط - الصفحة الأولى من ثلاث صفحات</span></div>
<div class="kicker">مبادئ تجربة الاستخدام والألوان</div>
<h1>تصميم واجهة<br>نظام إدارة المكتبة</h1>
<p class="subtitle">شرح مبسط لأسلوب الواجهة، وكيفية ترتيب عناصرها، ولماذا تعمل هذه الألوان معاً.</p>
<div class="dark-callout"><strong>الفكرة الرئيسية</strong><p class="small">تجعل الواجهة العثور على الكتاب وفهم حالته أمراً مباشراً. فهي تقود العضو من البحث إلى تفاصيل العنوان والحجز، وتساعد الموظف على إتمام الإعارة والإرجاع بدقة.</p></div>
<div class="warm-callout"><strong>ما الذي يميز تصميم Figma المقترح؟</strong><br><span class="small">فهرس واضح مع بحث بارز، وبطاقات كتب سهلة المسح، وحالة النسخ والإجراءات التالية في مواضع ثابتة. هذا اتجاه تصميم مقترح للمشروع، وليس وصفاً لواجهة موجودة.</span></div>
<div class="footer"><table><tr><td>نظام إدارة المكتبة | مبادئ تصميم الواجهة | الصفحة الأولى من ثلاث</td></tr></table></div>
'''

page2 = '''
<div class="brand"><strong>المكتبة | LMS</strong><span style="float:left">مبدأ التصميم</span></div>
<div class="kicker">مبدأ التصميم</div>
<h2>ترتيب واضح يجعل العثور على الكتب أسهل</h2>
<p class="lead">لكل جزء وظيفة: البحث يفتح الطريق إلى الفهرس، والعنوان يوضح الصفحة، وبطاقة الكتاب تعرض أهم المعلومات والإجراء التالي.</p>
<table class="cards" dir="rtl"><tr>
<td><span class="card-title">١. اجعل الكتاب في المقدمة</span><br><span class="card-body">اترك مساحة لغلاف الكتاب، وأظهر العنوان والمؤلف والتوفر قبل الوصف الطويل.</span></td>
<td><span class="card-title">٢. ترتيب بصري واضح</span><br><span class="card-body">يبدأ النظر بحقل البحث، ثم عنوان الصفحة والنتائج، ثم الإجراء الأساسي.</span></td>
<td><span class="card-title">٣. مجموعات سهلة المسح</span><br><span class="card-body">نظم النتائج والفئات والفلاتر في مجموعات تساعد على المقارنة والعثور السريع.</span></td>
</tr><tr>
<td><span class="card-title">٤. أنماط متسقة</span><br><span class="card-body">كرر شكل البطاقات والأزرار وشارات الحالة كي يتعلم المستخدم الواجهة مرة واحدة.</span></td>
<td><span class="card-title">٥. مسافات مريحة</span><br><span class="card-body">المساحة حول الغلاف والمعلومات والأزرار تقلل الازدحام وتجعل قراءة الفهرس أسهل.</span></td>
<td><span class="card-title">٦. حالة الإعارة ظاهرة</span><br><span class="card-body">بيّن المتاح والمحجوز والمعار والمتأخر بكلمة وأيقونة؛ لا تعتمد على اللون وحده.</span></td>
</tr></table>
<div class="rule"><strong>ببساطة:</strong> التصميم الجيد ليس زينة فقط. إنه يقلل وقت البحث ويجعل الخطوة التالية في الاستعارة أو الحجز واضحة.</div>
<div class="footer"><table><tr><td>نظام إدارة المكتبة | مبادئ تصميم الواجهة | الصفحة الثانية من ثلاث</td></tr></table></div>
'''

page3 = '''
<div class="brand"><strong>المكتبة | LMS</strong><span style="float:left">مبدأ الألوان</span></div>
<div class="kicker">مبدأ الألوان</div>
<h2>ألوان هادئة تترك للكتب مساحة للظهور</h2>
<p class="lead">خلفية دافئة ومريحة، ونص داكن سهل القراءة، وأخضر مكتبي للأفعال الأساسية. تظهر أغلفة الكتب بألوانها الطبيعية دون منافسة من الواجهة.</p>
<table class="swatches" dir="rtl">
<tr class="color-row"><td bgcolor="#25364A" height="48" style="background-color:#25364A">&nbsp;</td><td bgcolor="#FFFFFF" height="48" style="background-color:#FFFFFF">&nbsp;</td><td bgcolor="#F3EFE7" height="48" style="background-color:#F3EFE7">&nbsp;</td><td bgcolor="#28756B" height="48" style="background-color:#28756B">&nbsp;</td></tr>
<tr><td><span class="swatch-name">حبر داكن</span><br><span class="swatch-note">للعناوين والنصوص وعناصر التنقل التي يجب أن تبقى واضحة.</span></td><td><span class="swatch-name">أبيض نقي</span><br><span class="swatch-note">للبطاقات والمساحات النظيفة حول الأغلفة والمعلومات.</span></td><td><span class="swatch-name">رمل المكتبة</span><br><span class="swatch-note">خلفية دافئة تمنح صفحات الفهرس هدوءاً وراحة.</span></td><td><span class="swatch-name">أخضر المكتبة</span><br><span class="swatch-note">للأزرار الأساسية والاختيار النشط والروابط المهمة.</span></td></tr>
</table>
<div class="rule"><strong>قاعدة بسيطة:</strong> اجعل الخلفيات هادئة والنص واضحاً، واستخدم الذهبي الدافئ لتفصيل صغير أو تنبيه مهم فقط. اربط حالات التوفر والحجز والإعارة بكلمات وأيقونات واضحة، ولا تجعل اللون وحده يحمل المعنى.</div>
<p class="meta">هذه الألوان اتجاه مقترح للتحقق منه في Figma وليست مواصفات نهائية للطباعة. يمكن أن تضيف أغلفة الكتب ألواناً طبيعية إلى الواجهة.</p>
<div class="footer"><table><tr><td>نظام إدارة المكتبة | مبادئ تصميم الواجهة | الصفحة الثالثة من ثلاث</td></tr></table></div>
'''

html_doc = '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><style>' + CSS + '</style></head><body>'
html_doc += page1
html_doc += '<p class="page-break">&nbsp;</p>' + page2
html_doc += '<p class="page-break">&nbsp;</p>' + page3
html_doc += '</body></html>'
HTML.write_text(html_doc, encoding='utf-8')

# LibreOffice shapes Arabic text and applies bidirectional layout; add a warm
# full-page paper tint underneath while preserving searchable PDF text.
raw_pdf = TMP / 'library-management-system-ui-design-and-color-principles-ar.pdf'
A4_W, A4_H = A4
bg_pdf = TMP / 'lms-paper-background.pdf'
c = canvas.Canvas(str(bg_pdf), pagesize=A4)
c.setFillColor(HexColor('#F8F6F1'))
c.rect(0, 0, A4_W, A4_H, fill=1, stroke=0)
c.showPage(); c.save()

print('HTML:', HTML)
print('Raw PDF:', raw_pdf)
print('Final PDF:', OUT)
