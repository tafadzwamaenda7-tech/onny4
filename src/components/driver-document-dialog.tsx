import { useState } from "react";
import { Check, FileUp, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useDriverState } from "@/components/driver-state";
import { EvidencePicker } from "@/components/evidence-picker";
import { Choice, Field } from "@/components/ops-ui";
import { expiryLabel, type DriverDocument, type DriverDocumentKind } from "@/lib/fleet-sample";

const documentKinds: DriverDocumentKind[] = [
  "Driver licence",
  "Medical certificate",
  "Police clearance",
  "Defensive driving",
  "National ID",
];

export function DriverDocumentDialog({
  driverId,
  driverName,
  document,
  onClose,
}: {
  driverId: string;
  driverName: string;
  document?: DriverDocument;
  onClose: (message: string) => void;
}) {
  const { addDriverDocument, renewDriverDocument, removeDriverDocument } = useDriverState();
  const [kind, setKind] = useState<DriverDocumentKind>(document?.kind ?? "Driver licence");
  const [reference, setReference] = useState(document?.reference ?? "");
  const [issuer, setIssuer] = useState(document?.issuer ?? "");
  const [expiresOn, setExpiresOn] = useState(
    document?.expiresOn ?? new Date().toISOString().slice(0, 10),
  );
  const [photo, setPhoto] = useState(document?.photo ?? "");
  const [error, setError] = useState("");

  return (
    <Dialog open onOpenChange={(value) => !value && onClose("")}>
      <DialogContent>
        <DialogTitle>{document ? `Renew ${document.kind}` : `Add a document`}</DialogTitle>
        <DialogDescription>
          {driverName} · {driverId}. The photo or PDF is kept on the driver file .
        </DialogDescription>
        <form
          className="ops-form"
          onSubmit={(event) => {
            event.preventDefault();
            if (document) {
              const result = renewDriverDocument(document.id, expiresOn, photo || undefined);
              if (!result.ok) {
                setError(result.error);
                return;
              }
              onClose(`${document.kind} renewed · ${expiryLabel(expiresOn)}`);
              return;
            }
            const result = addDriverDocument({
              driverId,
              kind,
              reference,
              issuer,
              expiresOn,
              ...(photo ? { photo } : {}),
            });
            if (!result.ok) {
              setError(result.error);
              return;
            }
            onClose(`${kind} added to ${driverName}'s wallet.`);
          }}
        >
          {!document && (
            <>
              <Field label="Document type">
                <Choice
                  label="Document type"
                  value={kind}
                  onChange={(value) => setKind(value as DriverDocumentKind)}
                  options={documentKinds.map((item) => ({ value: item, label: item }))}
                />
              </Field>
              <Field label="Document number">
                <Input
                  value={reference}
                  maxLength={40}
                  placeholder="DL-… / MED-…"
                  onChange={(event) => setReference(event.target.value)}
                />
              </Field>
              <Field label="Issuer">
                <Input
                  value={issuer}
                  maxLength={60}
                  placeholder="VID Zimbabwe, City Health, ZRP…"
                  onChange={(event) => setIssuer(event.target.value)}
                />
              </Field>
            </>
          )}
          <Field
            label={document ? "New expiry" : "Expiry date"}
            {...(expiresOn ? { hint: expiryLabel(expiresOn) } : {})}
          >
            <Input
              type="date"
              value={expiresOn}
              onChange={(event) => setExpiresOn(event.target.value)}
            />
          </Field>
          <EvidencePicker
            label="Photo or PDF"
            value={photo || undefined}
            onChange={(value) => setPhoto(value)}
            hint="Shoot the certificate, licence, or clearance with the camera."
          />
          {error && <p className="form-error">{error}</p>}
          <div className="dialog-actions">
            {document && (
              <Button
                type="button"
                variant="destructive"
                onClick={() => {
                  const result = removeDriverDocument(document.id);
                  if (!result.ok) {
                    setError(result.error);
                    return;
                  }
                  onClose(`${document.kind} removed from the wallet.`);
                }}
              >
                <Trash2 />
                Remove
              </Button>
            )}
            <Button type="submit">
              {document ? <Check /> : <FileUp />}
              {document ? "Save renewal" : "Add document"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
