# قالب منشورات انستقرام (من أم لأم)

كاروسيل 4:5 (1080×1350)، خلفية عاجية، خط عناوين El Messiri وخط نص IBM Plex Sans Arabic (ملفات الخط في fonts/ ، رخصة OFL).
الألوان: عاجي #FAF5EF، نص بني غامق #2D2226، مرجاني #E4605A (لون القلب في الشعار)، أخضر هادي #2A9D8F، وردي فاتح #F8E7E1، نعناعي #E4F2EE.

التشغيل:
    node ig/kit/render.js spec.json out_dir

أي كلمة بين [[ ]] تطلع باللون المرجاني. \n = سطر جديد. لو طلع تحذير overflow اختصري النص.

أنواع الشرائح (2 إلى 10):
- cover: {pill, title, sub, image}   (لمنتجين: imageA و imageB بدل image)
- fact: {label, text, body, source}
- list: {label, title, items[3..4]}
- product: {brand, name, image, points[3], fit, nofit}
- compare: {title, a, b, imageA, imageB, rows[[label, a, b]...] (٥ صفوف كحد أقصى), verdict}   (✓ تتحول علامة صح خضراء)
- cta: {title?, question}   (فيها "احفظيه" و"الرابط في البايو" والإفصاح تلقائياً)

ترتيب مقترح:
- نصيحة + منتج: cover, fact, list, product, cta
- منتج مفيد: cover, fact, product, list (طريقة استخدام أو أشياء تنتبهين لها), cta
- مقارنة: cover, fact (المشكلة), compare, product (المنتج الأنسب غالباً) أو list, cta

صور المنتجات (إلزامية في كل كاروسيل: الغلاف، وشريحة product أو compare):
- المسار ملف محلي (png, jpg, webp)، والقالب يقص الفراغ الأبيض حول المنتج لحاله.
- المصدر موقع الشركة المصنّعة الرسمي فقط، نفس الموديل واللون القريب. ممنوع صور أمازون.
- اختاري صورة المنتج لحاله على خلفية بيضاء أو شفافة، 800 بكسل وفوق، بدون شارات جوائز أو نجوم أو أسعار أو شعارات متاجر.
- "WARNING no product photo" يعني الكاروسيل بدون صورة منتج، و"WARNING low resolution" يعني الصورة صغيرة.
