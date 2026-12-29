import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Flex, formatBytes, Modal, Select } from "@zelefy/ui";
import type { ModalComponentProps } from "@/shared/lib/stores";
import { getLibraryName } from "../../lib";
import { useLibrariesWithStats, useMoveLibraryFiles } from "../../model";

export const MoveLibraryFilesModal = ({
    libraryId,
    onClose,
}: ModalComponentProps<"moveLibraryFiles">) => {
    const { t } = useTranslation();

    const { data: librariesWithStats = [] } = useLibrariesWithStats();
    const { mutate: moveFiles } = useMoveLibraryFiles();

    const { sourceLibrary, targetOptions } = useMemo(() => {
        const source = librariesWithStats.find((lib) => lib.libraryId === libraryId) ?? null;

        const options = librariesWithStats
            .filter((lib) => lib.libraryId !== libraryId)
            .map((lib) => ({
                value: lib.libraryId,
                label: `${getLibraryName(lib, t("settings.storage.types.library"))}${lib.isPrimary ? " (Primary)" : ""} - ${formatBytes(lib.usedSizeBytes)}`,
            }));

        return { sourceLibrary: source, targetOptions: options };
    }, [librariesWithStats, libraryId, t]);

    const [targetId, setTargetId] = useState<number | undefined>(() => targetOptions[0]?.value);
    const selectedTargetId = targetId ?? targetOptions[0]?.value;

    const handleConfirm = () => {
        if (!selectedTargetId) return;

        moveFiles({ fromLibraryId: libraryId, toLibraryId: selectedTargetId });
        onClose();
    };

    const sourceName = getLibraryName(sourceLibrary, t("settings.storage.types.library"));
    const filesCount = sourceLibrary?.filesCount ?? 0;
    const usedSize = formatBytes(sourceLibrary?.usedSizeBytes ?? 0);

    return (
        <Modal
            open
            onOpenChange={(open) => !open && onClose()}
            title={t("modal.move_library_files.title")}
            actions={
                <Flex justify="flex-end" gap="sm">
                    <Button variant="secondary" onClick={onClose}>
                        {t("common.cancel")}
                    </Button>
                    <Button
                        disabled={!selectedTargetId || filesCount === 0}
                        onClick={handleConfirm}
                    >
                        {t("modal.move_library_files.confirm")}
                    </Button>
                </Flex>
            }
        >
            <Flex direction="column" gap="md">
                <p>
                    {t("modal.move_library_files.description", {
                        source: sourceName,
                        count: filesCount,
                        size: usedSize,
                    })}
                </p>

                <Select
                    value={selectedTargetId}
                    onChange={(val) => setTargetId(val)}
                    options={targetOptions}
                    placeholder={t("modal.move_library_files.target_placeholder")}
                />
            </Flex>
        </Modal>
    );
};
