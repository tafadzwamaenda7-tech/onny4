import { useRef, useState } from "react";
import { Camera, FileText, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";

const MAX_BYTES = 3 * 1024 * 1024;

export function AttachmentLink({
  value,
  name,
  label = "Attachment",
}: {
  value: string;
  name?: string | undefined;
  label?: string;
}) {
  const isImage = value.startsWith("data:image/");
  return (
    <a
      className="evidence-link"
      href={value}
      target="_blank"
      rel="noreferrer"
      download={name || undefined}
    >
      {isImage ? (
        <img className="evidence-thumb" src={value} alt="" />
      ) : (
        <FileText className="evidence-thumb-icon" aria-hidden="true" />
      )}
      {name || label}
    </a>
  );
}

export function EvidencePicker({
  value,
  onChange,
  name,
  label = "Photo evidence",
  hint,
  allowFiles = false,
  allowCamera = true,
}: {
  value?: string | undefined;
  onChange: (value: string, name: string) => void;
  name?: string | undefined;
  label?: string;
  hint?: string;
  allowFiles?: boolean;
  allowCamera?: boolean;
}) {
  const cameraInput = useRef<HTMLInputElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [pickedName, setPickedName] = useState("");

  const isImage = value?.startsWith("data:image/") ?? false;
  const displayName = name || pickedName;

  function readFile(file: File) {
    if (!file.type.startsWith("image/") && !(allowFiles && file.type === "application/pdf")) {
      setError(
        allowFiles
          ? "Choose a photo (JPEG, PNG, HEIC) or a PDF."
          : "Choose a photo (JPEG, PNG, or HEIC image).",
      );
      return;
    }
    if (file.size > MAX_BYTES) {
      setError(`Keep the ${file.type === "application/pdf" ? "file" : "photo"} under 3 MB.`);
      return;
    }
    setError("");
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPickedName(file.name);
        onChange(reader.result, file.name);
      }
    };
    reader.readAsDataURL(file);
  }

  return (
    <div className="evidence-field">
      <span className="field-label">{label}</span>
      <input
        ref={cameraInput}
        type="file"
        accept="image/*"
        capture="environment"
        className="evidence-input"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) readFile(file);
        }}
      />
      <input
        ref={fileInput}
        type="file"
        accept={allowFiles ? "image/*,application/pdf" : "image/*"}
        className="evidence-input"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) readFile(file);
        }}
      />
      {value ? (
        <div className="evidence-preview">
          {isImage ? (
            <img src={value} alt={`${label} preview`} />
          ) : (
            <span className="evidence-file">
              <FileText aria-hidden="true" />
              <span>{displayName || "File attached"}</span>
            </span>
          )}
          <span className="evidence-actions">
            {isImage ? (
              allowCamera && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => cameraInput.current?.click()}
                >
                  <Camera />
                  Retake
                </Button>
              )
            ) : (
              <Button asChild size="sm" variant="outline">
                <a
                  href={value}
                  download={displayName || "attachment"}
                  target="_blank"
                  rel="noreferrer"
                >
                  Open
                </a>
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => fileInput.current?.click()}
            >
              <Upload />
              Replace
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => onChange("", "")}>
              <X />
              Remove
            </Button>
          </span>
        </div>
      ) : (
        <span className="evidence-actions">
          {allowCamera && (
            <Button type="button" variant="outline" onClick={() => cameraInput.current?.click()}>
              <Camera />
              Take photo
            </Button>
          )}
          <Button type="button" variant="outline" onClick={() => fileInput.current?.click()}>
            <Upload />
            {allowFiles ? "Upload photo or PDF" : "Upload photo"}
          </Button>
        </span>
      )}
      <small className="evidence-hint">
        {error ||
          hint ||
          (allowFiles
            ? "Take a photo on your phone, or upload a photo or PDF from your phone or computer."
            : "Take a photo on your phone, or upload one from your phone or computer.")}
      </small>
    </div>
  );
}
