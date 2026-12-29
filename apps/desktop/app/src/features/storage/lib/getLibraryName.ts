import type { Library } from "@/entities/library";

export const getLibraryName = (lib: Library | null, primaryLabel: string) => {
    if (lib?.isPrimary) return primaryLabel;
    return lib?.path.match(/([^\\/]+)[\\/]zelefy-data[\\/]/)?.[1] + "\\" || lib?.path;
};
