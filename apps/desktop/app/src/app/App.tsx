import { RouterProvider } from "react-router";
import { router } from "./router";
import { usePlayerBridge } from "@/features/player";
import { useJobsBridge } from "@/features/task";
import { useEnsureProfiles } from "@/entities/profile";
import { useSessionStore } from "@/features/auth";

const App = () => {
    usePlayerBridge();
    useJobsBridge();
    const profileId = useSessionStore((s) => s.profileId);
    useEnsureProfiles([profileId]);

    return (
        <>
            <RouterProvider router={router} />
        </>
    );
};

export default App;
