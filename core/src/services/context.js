import { createContext, useState, useContext } from "react";
import { useSearchParams } from "next/navigation"; // Ajuste conforme sua versão do Next.js

// Cria o contexto
const CampaignContext = createContext();

// Hook para usar o contexto mais facilmente
export const useCampaignContext = () => useContext(CampaignContext);

// Provider que vai envolver os componentes e compartilhar o estado
export const CampaignProvider = ({ children }) => {
  const [firstShot, setFirstShot] = useState(false);
  const refs = useSearchParams()?.getAll("ref");
  const campaignMode = refs?.length === 1 && !firstShot;

  return (
    <CampaignContext.Provider value={{ campaignMode, setFirstShot }}>
      {children}
    </CampaignContext.Provider>
  );
};
