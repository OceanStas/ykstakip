# Google girişi ve bulut yedeği kurulumu

Site Google ile giriş ve kullanıcıya özel Firestore kaydı için hazırlandı. Firebase projesine ait web uygulaması ayarları eklenmeden Google düğmesi bilerek kapalı kalır; bu sırada mevcut yerel kayıtlar çalışmaya devam eder.

1. Firebase Console'da bir proje oluştur.
2. Project settings > General > Your apps bölümünden Web uygulaması ekle. Gösterilen `apiKey`, `authDomain`, `projectId` ve `appId` değerlerini `firebase-config.js` dosyasındaki aynı alanlara koy. Bunlar web uygulamasının istemci ayarlarıdır; Service account private key'i ekleme.
3. Authentication > Sign-in method bölümünde Google sağlayıcısını etkinleştir.
4. Authentication > Settings > Authorized domains listesine `oceanstas.github.io` ekle.
5. Firestore Database oluştur ve `firestore.rules` içeriğini Firestore > Rules bölümüne yayımla. Kurallar her hesabın yalnızca kendi UID belgesini okumasına ve yazmasına izin verir.
6. `firebase-config.js`, `cloud.js`, `firestore.rules` ve güncel `index.html` dosyalarını GitHub deposuna yükle.

İlk Google girişinde o tarayıcıda bulunan `yks27` kaydı kullanıcının Firestore belgesine aktarılır. Sonraki girişlerde bulut kaydı yüklenir; oturum değişiklikleri buluta yazılır ve diğer açık cihazlara eşitlenir. Kullanıcı çıkış yapsa da bulut kaydı silinmez.
