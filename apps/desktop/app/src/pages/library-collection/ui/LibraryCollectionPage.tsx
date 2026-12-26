import { Link, Outlet, useMatch, useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import { Button, Flex, Icon, Tabs } from "@zelefy/ui";

export const LibraryCollectionPage = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const tab = useMatch("/library/collection/:tab")?.params.tab;

    return (
        <>
            <Flex justify="space-between" align="center">
                <Button
                    as={Link}
                    to={"/library"}
                    variant="ghost"
                    size="small"
                    colorScheme={{ bgColorHover: "transparent" }}
                >
                    <Icon name="common-chevron-left" size={14} />
                    {t("library.title")}
                </Button>

                <Tabs
                    active={tab}
                    tabs={[
                        { label: t("library-collection.local.title"), value: "local" },
                        { label: t("library-collection.history.title"), value: "history" },
                    ]}
                    onTabClick={(value) => void navigate(value)}
                />
            </Flex>

            <Outlet />
        </>
    );
};
