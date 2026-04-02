/* eslint-disable @typescript-eslint/no-explicit-any */
declare global {
    interface Window {
        showSaveFilePicker?: (opts?: any) => Promise<any>;
    }
}

/**
 * Reliable cross-browser file download helper.
 *
 * Uses the File System Access API (showSaveFilePicker) when available,
 * which gives a native Save-As dialog with the correct filename.
 * Falls back to an anchor-click approach with a delayed cleanup.
 */
export async function downloadFile(blob: Blob, filename: string) {
    // Modern browsers: use File System Access API for a proper Save-As dialog.
    if (typeof window.showSaveFilePicker === "function") {
        try {
            const handle = await window.showSaveFilePicker({
                suggestedName: filename,
                types: [
                    {
                        description: "File",
                        accept: { [blob.type || "application/octet-stream"]: [] as string[] }
                    }
                ]
            });
            const writable = await handle.createWritable();
            await writable.write(blob);
            await writable.close();
            return;
        } catch (err: any) {
            // User cancelled the dialog — silently return.
            if (err?.name === "AbortError") return;
            // Any other error — fall through to anchor approach.
            console.warn("[download] showSaveFilePicker failed, using fallback", err);
        }
    }

    // Fallback: anchor element click.
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.style.display = "none";
    document.body.appendChild(a);

    // Use setTimeout to ensure the element is fully in the DOM before clicking.
    await new Promise<void>((resolve) => {
        setTimeout(() => {
            a.click();
            resolve();
        }, 0);
    });

    // Delay cleanup so the browser can initiate the download.
    setTimeout(() => {
        a.remove();
        URL.revokeObjectURL(url);
    }, 3000);
}
