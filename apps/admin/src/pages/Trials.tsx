import { TrialsView } from '../modules/trials';

export function Trials() {
  return (
    <div className="py-6 pl-4 sm:pl-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Sınaq İdarəetməsi</h1>
        <p className="text-gray-600 mt-1">Agentlik və yaşayış kompleksi sınaq müddətlərini idarə edin</p>
      </div>
      <TrialsView />
    </div>
  );
}
