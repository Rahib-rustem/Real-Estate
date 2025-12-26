export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-lg shadow-sm p-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-6">Məxfilik siyasəti</h1>
          <div className="prose prose-blue max-w-none">
            <p className="text-gray-600 mb-6">
              <strong>Son yeniləmə:</strong> {new Date().toLocaleDateString('az-AZ')}
            </p>

            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-4">1. Toplanan məlumatlar</h2>
            <p className="text-gray-700 mb-4">
              Platformamızdan istifadə edərkən aşağıdakı məlumatları toplayırıq:
            </p>
            <ul className="list-disc pl-6 text-gray-700 space-y-2 mb-4">
              <li><strong>Şəxsi məlumatlar:</strong> Ad, soyad, telefon nömrəsi, email ünvanı</li>
              <li><strong>Elan məlumatları:</strong> Əmlak haqqında məlumatlar, şəkillər, qiymət</li>
              <li><strong>Texniki məlumatlar:</strong> IP ünvanı, brauzer tipi, cihaz məlumatları</li>
              <li><strong>İstifadə məlumatları:</strong> Saytda aktivlik, baxış statistikası</li>
            </ul>

            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-4">2. Məlumatların istifadəsi</h2>
            <p className="text-gray-700 mb-4">Topladığımız məlumatları aşağıdakı məqsədlər üçün istifadə edirik:</p>
            <ul className="list-disc pl-6 text-gray-700 space-y-2 mb-4">
              <li>Xidmətlərimizi təqdim etmək və hesabınızı idarə etmək</li>
              <li>Elanları dərc etmək və moderasiya etmək</li>
              <li>Sizimlə əlaqə saxlamaq və dəstək göstərmək</li>
              <li>Platformanın təhlükəsizliyini təmin etmək</li>
              <li>Xidmətlərimizi təkmilləşdirmək və analiz etmək</li>
              <li>Qanuni tələblərə cavab vermək</li>
            </ul>

            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-4">3. Məlumatların paylaşılması</h2>
            <p className="text-gray-700 mb-4">
              Şəxsi məlumatlarınızı üçüncü tərəflərlə paylaşmırıq, aşağıdakı hallar istisna olmaqla:
            </p>
            <ul className="list-disc pl-6 text-gray-700 space-y-2 mb-4">
              <li>Sizin açıq razılığınız olduqda</li>
              <li>Qanuni tələblər və məhkəmə qərarları əsasında</li>
              <li>Xidmət provayderləri (ödəniş sistemləri, hosting) ilə</li>
              <li>Platformanın təhlükəsizliyini qorumaq üçün</li>
            </ul>

            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-4">4. Cookies</h2>
            <p className="text-gray-700 mb-4">
              Saytımız sizin təcrübənizi yaxşılaşdırmaq üçün cookies istifadə edir. Cookies-i
              brauzer parametrlərindən idarə edə bilərsiniz.
            </p>

            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-4">5. Məlumat təhlükəsizliyi</h2>
            <p className="text-gray-700 mb-4">
              Məlumatlarınızın təhlükəsizliyini təmin etmək üçün müasir texnologiyalardan istifadə edirik:
            </p>
            <ul className="list-disc pl-6 text-gray-700 space-y-2 mb-4">
              <li>SSL şifrələmə</li>
              <li>Təhlükəsiz server infrastrukturu</li>
              <li>Müntəzəm təhlükəsizlik yoxlamaları</li>
              <li>Məhdud giriş nəzarəti</li>
            </ul>

            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-4">6. Sizin hüquqlarınız</h2>
            <p className="text-gray-700 mb-4">Şəxsi məlumatlarınızla bağlı aşağıdakı hüquqlara maliksiniz:</p>
            <ul className="list-disc pl-6 text-gray-700 space-y-2 mb-4">
              <li>Məlumatlarınıza baxmaq və yeniləmək</li>
              <li>Məlumatlarınızın silinməsini tələb etmək</li>
              <li>Məlumat emalına etiraz etmək</li>
              <li>Məlumatlarınızı köçürmək</li>
            </ul>

            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-4">7. Uşaqların məxfiliyi</h2>
            <p className="text-gray-700 mb-4">
              Platformamız 18 yaşdan kiçik şəxslər üçün nəzərdə tutulmayıb. Bilərəkdən 18 yaşdan kiçik
              şəxslərdən məlumat toplamırıq.
            </p>

            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-4">8. Dəyişikliklər</h2>
            <p className="text-gray-700 mb-4">
              Bu məxfilik siyasətini istənilən vaxt yeniləyə bilərik. Dəyişikliklər bu səhifədə dərc edildikdən
              sonra qüvvəyə minir. Vacib dəyişiklikləri email vasitəsilə bildirəcəyik.
            </p>

            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-4">9. Əlaqə</h2>
            <p className="text-gray-700 mb-4">
              Məxfilik siyasəti ilə bağlı suallarınız varsa, bizimlə əlaqə saxlayın:
              <br />
              Email: <a href="mailto:privacy@apartments.az" className="text-blue-600 hover:underline">privacy@apartments.az</a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
