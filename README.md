# Luxury Touch

- `website/index.html`: মূল ওয়েবসাইট
- `website/offer.html`: বুস্টের ল্যান্ডিং পেজ। প্রতিটা ডিজাইনের আলাদা লিংক: `offer.html?p=LT-01` থেকে `offer.html?p=LT-16`
- `android/`: native Android অ্যাপ (Java, কোনো WebView নেই)

## দাম ও স্টক বদলানো
`website/products.js` খুলে `"price": null` এর জায়গায় সংখ্যা লিখুন, যেমন `"price": 2450`। আগের দাম কাটা দেখাতে `"oldPrice": 2900`। স্টক শেষ হলে `"inStock": false`।

## ডেলিভারি চার্জ, ফোন, WhatsApp, Meta Pixel
সব `website/config.js` ফাইলে।

## লাইভ সাইট
- ওয়েবসাইট: https://shazib11.github.io/luxurytouch/
- বুস্টের লিংক: https://shazib11.github.io/luxurytouch/offer.html?p=LT-01 (LT-01 থেকে LT-16)

`website` ফোল্ডারের ফাইলগুলো `gh-pages` ব্রাঞ্চ থেকে লাইভ হয়। অ্যাপ এই ঠিকানার `products.js` ও `config.js` পড়ে দাম ও স্টক আপডেট করে। নিজের ডোমেইনে নিলে `Shop.java` এর `SITE` আর `og:image` বদলে নতুন APK বানাতে হবে।

## ভাষা
ডিফল্ট ইংরেজি। লিংকের শেষে `lang=bn` দিলে বাংলায় খোলে, যেমন `offer.html?p=LT-12&lang=bn`। `products.js` এ বাংলা লেখা অ্যাপ ও বাংলা সাইটের জন্য, `en` অংশটা ইংরেজি সাইটের জন্য।
