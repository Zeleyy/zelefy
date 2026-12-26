import { useTranslation } from "react-i18next";

export const LocalPlaylistsTab = () => {
    const { t } = useTranslation();

    return (
        <>
            <h2>{t("library-collection.local.title")}</h2>
        </>
    );
};
