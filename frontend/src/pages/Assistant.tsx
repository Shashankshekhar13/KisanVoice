import VoiceAssistant from "../components/VoiceAssistant";
import type { Lang } from "../types";

export default function Assistant({
  lang,
  onChangeLang,
  onBack,
}: {
  lang: Lang;
  onChangeLang: (l: Lang) => void;
  onBack?: () => void;
}) {
  return <VoiceAssistant lang={lang} onChangeLang={onChangeLang} onBack={onBack} />;
}
