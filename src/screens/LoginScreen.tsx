import { useEffect, useState } from 'react';
import { BallMark } from '../components/Brand';
import { authErrorMessage, redirectError, signInWithGoogle } from '../data/auth';

export default function LoginScreen() {
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void redirectError().then((message) => {
      if (message) setError(message);
    });
  }, []);

  const enter = () => {
    setError(null);
    signInWithGoogle().catch((e: unknown) => {
      setError(authErrorMessage(e));
    });
  };

  return (
    <div className="mx-auto flex h-full max-w-sm flex-col justify-center gap-8 p-6">
      <div className="space-y-4">
        <BallMark className="h-14 w-14" />
        <div>
          <h1 className="text-[28px] leading-tight font-semibold">Padel Mind &amp; Match</h1>
          <p className="mt-2 text-soft">
            Registra cómo gana y pierde los puntos tu pareja, y lo que sienten en pista, para tener el informe al
            terminar.
          </p>
        </div>
      </div>
      <button
        onClick={enter}
        className="h-14 rounded-xl bg-brand text-[17px] font-semibold text-white shadow-card transition-colors active:bg-brand-strong"
      >
        Entrar con Google
      </button>
      {error && <p className="text-center text-sm text-bad">{error}</p>}
    </div>
  );
}
