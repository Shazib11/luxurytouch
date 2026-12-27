# Luxury Touch

- `website/index.html`: মূল ওয়েবসাইট
- `website/offer.html`: বুস্টের ল্যান্ডিং পেজ। প্রতিটা ডিজাইনের আলাদা লিংক: `offer.html?p=LT-01` থেকে `offer.html?p=LT-11`
- `android/`: native Android অ্যাপ (Java, কোনো WebView নেই)

## দাম ও স্টক বদলানো
`website/products.js` খুলে `"price": null` এর জায়গায় সংখ্যা লিখুন, যেমন `"price": 2450`। আগের দাম কাটা দেখাতে `"oldPrice": 2900`। স্টক শেষ হলে `"inStock": false`।

## ডেলিভারি চার্জ, ফোন, WhatsApp, Meta Pixel
সব `website/config.js` ফাইলে।

## হোস্টিং
`website` ফোল্ডারের ভেতরের সব ফাইল হোস্টিংয়ের `public_html` এ রাখুন। ঠিকানা `https://niboi.com/` হলে অ্যাপ নিজে থেকেই `products.js` আর `config.js` পড়ে দাম ও স্টক আপডেট করবে। অন্য ঠিকানা হলে `android/src/bd/luxurytouch/app/Shop.java` এর `SITE` বদলে নতুন APK বানাতে হবে।

ফেসবুকে শেয়ার করলে ছবি দেখাতে `index.html` ও `offer.html` এর `og:image` এ পুরো ঠিকানা দিন, যেমন `https://niboi.com/img/og.jpg`।
