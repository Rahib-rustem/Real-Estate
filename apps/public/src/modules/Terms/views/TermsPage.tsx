export default function TermsPage() {
  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-lg shadow-sm p-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-6">İstifadə qaydaları</h1>
          <div className="prose prose-blue max-w-none">
            <p className="text-gray-600 mb-6">
              <strong>Son yeniləmə:</strong> {new Date().toLocaleDateString('az-AZ')}
            </p>

            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-4">1. Ümumi müddəalar</h2>
            <p className="text-gray-700 mb-4">
              Bu platformadan istifadə etməklə siz aşağıdakı istifadə qaydalarını qəbul etmiş olursunuz.
              Qaydalarla razılaşmırsınızsa, platformadan istifadə etməyiniz xahiş olunur.
            </p>

            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-4">2. İstifadəçi hesabı</h2>
            <ul className="list-disc pl-6 text-gray-700 space-y-2 mb-4">
              <li>Qeydiyyatdan keçərkən doğru məlumat təqdim etməlisiniz</li>
              <li>Hesab məlumatlarınızın təhlükəsizliyindən siz məsulsiniz</li>
              <li>Hər istifadəçiyə yalnız bir hesab icazə verilir</li>
              <li>Hesabınızı başqası ilə bölüşə bilməzsiniz</li>
            </ul>

            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-4">3. Elan yerləşdirmə qaydaları</h2>
            <ul className="list-disc pl-6 text-gray-700 space-y-2 mb-4">
              <li>Yalnız öz sahibi olduğunuz və ya səlahiyyətiniz olan əmlak haqqında elan yerləşdirə bilərsiniz</li>
              <li>Elan məlumatları dəqiq və aktual olmalıdır</li>
              <li>Qanunsuz, aldadıcı və ya yanlış məlumat yerləşdirmək qadağandır</li>
              <li>Eyni əmlak üçün bir neçə elan yaratmaq qadağandır</li>
              <li>Şəkillər keyfiyyətli və əmlakı düzgün əks etdirməlidir</li>
            </ul>

            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-4">4. Qadağan edilən fəaliyyətlər</h2>
            <ul className="list-disc pl-6 text-gray-700 space-y-2 mb-4">
              <li>Spam və ya avtomatik elan yerləşdirmə</li>
              <li>Başqalarının şəxsi məlumatlarını icazəsiz istifadə etmək</li>
              <li>Platformanın təhlükəsizliyini pozma cəhdləri</li>
              <li>Digər istifadəçiləri aldatma və ya zərər vermə</li>
              <li>Qeyri-qanuni məqsədlər üçün platformadan istifadə</li>
            </ul>

            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-4">5. Ödənişlər və geri qaytarma</h2>
            <p className="text-gray-700 mb-4">
              Premium xidmətlər üçün ödənişlər qabaqcadan həyata keçirilir. Xidmət aktivləşdirildikdən sonra
              ödəniş geri qaytarılmır. Texniki problemlər zamanı xidmət müddəti uzadıla bilər.
            </p>

            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-4">6. Məsuliyyət məhdudiyyəti</h2>
            <p className="text-gray-700 mb-4">
              Platformada yerləşdirilən elanların düzgünlüyünə görə elan sahibi məsuliyyət daşıyır.
              Biz elanların doğruluğuna və əmlakın vəziyyətinə görə məsuliyyət daşımırıq.
            </p>

            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-4">7. Dəyişikliklər</h2>
            <p className="text-gray-700 mb-4">
              Bu istifadə qaydalarını istənilən vaxt dəyişdirmək hüququnu özümüzdə saxlayırıq.
              Dəyişikliklər bu səhifədə dərc edildikdən sonra qüvvəyə minir.
            </p>

            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-4">8. Əlaqə</h2>
            <p className="text-gray-700 mb-4">
              İstifadə qaydaları ilə bağlı suallarınız varsa, bizimlə əlaqə saxlayın:
              <br />
              Email: <a href="mailto:support@apartments.az" className="text-blue-600 hover:underline">support@apartments.az</a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
