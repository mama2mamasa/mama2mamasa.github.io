# قالب منشورات انستقرام (من أم لأم)

كاروسيل 4:5 (1080×1350)، خلفية عاجية، خط عناوين El Messiri وخط نص IBM Plex Sans Arabic (ملفات الخط في fonts/ ، رخصة OFL).
الألوان: عاجي #FAF5EF، نص بني غامق #2D2226، مرجاني #E4605A (لون القلب في الشعار)، أخضر هادي #2A9D8F، وردي فاتح #F8E7E1، نعناعي #E4F2EE.

التشغيل:
    node ig/kit/render.js spec.json out_dir

أي كلمة بين [[ ]] تطلع باللون المرجاني. \n = سطر جديد. لو طلع تحذير overflow اختصري النص.

أنواع الشرائح (2 إلى 10):
- cover: {pill, title, sub}
- fact: {label, text, body, source}
- list: {label, title, items[3..4]}
- product: {brand, name, points[3], fit, nofit}
- compare: {title, a, b, rows[[label, a, b]...], verdict}   (✓ تتحول علامة صح خضراء)
- cta: {title?, question}   (فيها "احفظيه" و"الرابط في البايو" والإفصاح تلقائياً)

ترتيب مقترح:
- نصيحة + منتج: cover, fact, list, product, cta
- منتج مفيد: cover, fact, product, list (طريقة استخدام أو أشياء تنتبهين لها), cta
- مقارنة: cover, fact (المشكلة), compare, product (المنتج الأنسب غالباً) أو list, cta
