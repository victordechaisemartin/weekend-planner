import EventTitle from "@/components/ui/EventTitle";

const STEPS = [
  "Créez un projet Supabase.",
  "Ouvrez le SQL Editor et exécutez supabase/migrations/0001_initial.sql.",
  "Copiez .env.example vers .env.local et ajoutez l'adresse et la clé publique du projet.",
  "Redémarrez l'application.",
];

export default function SetupPage() {
  return (
    <div className="min-h-screen bg-cream px-6 py-12 space-y-6">
      <EventTitle className="text-3xl" />
      <div className="bg-white rounded-3xl shadow-sm p-6 space-y-4">
        <h1 className="text-xl font-bold text-charcoal">Il manque la base de données</h1>
        <p className="text-sm text-charcoal/70">
          L&apos;application fonctionne, mais elle n&apos;est reliée à aucune base de données.
        </p>
        <ol className="list-decimal pl-5 space-y-2 text-sm text-charcoal/80">
          {STEPS.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </div>
    </div>
  );
}
