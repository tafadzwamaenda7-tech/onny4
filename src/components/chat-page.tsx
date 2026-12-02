import { Fragment, useEffect, useRef, useState, type ChangeEvent } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Camera,
  Check,
  ImagePlus,
  MessageCircle,
  Navigation,
  Phone,
  Search,
  Send,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DriverShell } from "@/components/driver-shell";
import { useDriverState } from "@/components/driver-state";
import { ConfirmDialog, Tag } from "@/components/ops-ui";
import {
  initialsOf,
  kindLabel,
  threadTime,
  type ChatContact,
  type ContactKind,
} from "@/lib/chat-sample";

type Filter = "all" | "team" | "drivers" | "partners";

const kindTone: Record<ContactKind, "accent" | "info" | "success" | "warn" | "neutral"> = {
  driver: "success",
  sales: "info",
  support: "accent",
  workshop: "warn",
  client: "neutral",
  supplier: "neutral",
};

const filterLabels: { key: Filter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "team", label: "Team" },
  { key: "drivers", label: "Drivers" },
  { key: "partners", label: "Partners" },
];

function dayLabel(at: string) {
  return at.split(",")[0]?.trim().toUpperCase() || "RECENT";
}

function useChatContacts() {
  const { drivers, partners, activeRole } = useDriverState();
  const driverContacts: ChatContact[] = drivers.map((driver) => ({
    id: driver.id,
    ref: driver.id,
    name: driver.name,
    handle: `@${driver.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ".")
      .replace(/^\.+|\.+$/g, "")}`,
    kind: "driver",
    label: driver.status === "invited" ? "Driver · invited" : `Driver · ${driver.vehicle}`,
    phone: driver.phone,
    online: driver.status === "online",
    intro: `Linked to ${driver.ownerId}`,
  }));
  if (activeRole === "driver") {
    return partners.filter((partner) => partner.kind === "support" || partner.kind === "workshop");
  }
  if (activeRole === "support") {
    return [
      ...driverContacts,
      ...partners.filter((partner) => partner.kind === "client" || partner.kind === "workshop"),
    ];
  }
  if (activeRole === "sales") {
    return partners.filter(
      (partner) =>
        partner.kind === "client" || partner.kind === "support" || partner.kind === "supplier",
    );
  }
  if (activeRole === "accounting") {
    return [...driverContacts, ...partners.filter((partner) => partner.kind === "support")];
  }
  if (activeRole === "mechanic") {
    return [
      ...driverContacts,
      ...partners.filter((partner) => partner.kind === "workshop" || partner.kind === "support"),
    ];
  }
  return [...driverContacts, ...partners];
}

function inFilter(kind: ContactKind, filter: Filter) {
  if (filter === "all") return true;
  if (filter === "drivers") return kind === "driver";
  if (filter === "team") return kind === "sales" || kind === "support" || kind === "workshop";
  return kind === "client" || kind === "supplier";
}

function ChatInbox({ selectedId }: { selectedId?: string }) {
  const { threads, unread } = useDriverState();
  const contacts = useChatContacts();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");

  const unreadTotal = Object.values(unread).reduce((total, value) => total + value, 0);
  const search = query.trim().toLowerCase();
  const rows = contacts.filter((contact) => {
    if (!inFilter(contact.kind, filter)) return false;
    if (!search) return true;
    return [contact.name, contact.handle, contact.label, contact.ref, contact.kind].some((value) =>
      value.toLowerCase().includes(search),
    );
  });

  return (
    <aside className="chat-inbox" aria-label="Conversations">
      <header className="inbox-head">
        <div>
          <span className="inbox-kicker">Messages</span>
          <h1>Inbox</h1>
        </div>
        <span className={`inbox-unread ${unreadTotal ? "has-new" : ""}`}>
          {unreadTotal ? `${unreadTotal} new` : "All read"}
        </span>
      </header>

      <label className="chat-search">
        <Search />
        <Input
          aria-label="Search conversations"
          value={query}
          maxLength={60}
          placeholder="Name, @handle or reference"
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>

      <div className="chat-filters" role="group" aria-label="Filter conversations">
        {filterLabels.map((item) => {
          const count = contacts.filter((contact) => inFilter(contact.kind, item.key)).length;
          return (
            <button
              key={item.key}
              type="button"
              className={`chat-filter ${filter === item.key ? "active" : ""}`}
              data-state={filter === item.key ? "active" : "inactive"}
              aria-pressed={filter === item.key}
              onClick={() => setFilter(item.key)}
            >
              {item.label}
              <span>{count}</span>
            </button>
          );
        })}
      </div>

      <div className="chat-rows">
        {rows.map((contact) => {
          const messages = threads[contact.id];
          const last = messages?.at(-1);
          const count = unread[contact.id] ?? 0;
          return (
            <Link
              key={contact.id}
              to="/chat/$contactId"
              params={{ contactId: contact.id }}
              className={`chat-row ${selectedId === contact.id ? "active" : ""}`}
            >
              <span className={`contact-avatar kind-${contact.kind}`}>
                {contact.photo ? (
                  <img src={contact.photo} alt={`${contact.name} logo`} />
                ) : (
                  initialsOf(contact.name)
                )}
                <span className={`presence ${contact.online ? "on" : ""}`} />
              </span>
              <span className="chat-row-main">
                <span className="chat-row-top">
                  <strong>{contact.name}</strong>{" "}
                  <Tag tone={kindTone[contact.kind]}>{kindLabel[contact.kind]}</Tag>{" "}
                  <small>{threadTime(messages)}</small>
                </span>{" "}
                <span className="chat-row-handle">
                  {contact.handle} · {contact.ref}
                </span>{" "}
                <span className="chat-row-preview">
                  {last
                    ? `${last.mine ? "You: " : ""}${
                        last.image ? (last.text ? `Photo · ${last.text}` : "Photo") : last.text
                      }`
                    : "Start a conversation"}
                </span>
              </span>
              {count > 0 && <span className="unread-dot">{count}</span>}
            </Link>
          );
        })}
        {!rows.length && (
          <div className="chat-empty">
            <Search />
            <strong>No matches</strong> <small>Try a name, @handle, or account reference.</small>
          </div>
        )}
      </div>
    </aside>
  );
}

export function ChatInboxPage() {
  return (
    <DriverShell>
      <div className="inbox-layout">
        <ChatInbox />
        <div className="inbox-empty">
          <span className="inbox-empty-icon">
            <MessageCircle />
          </span>
          <h2>Pick a conversation</h2>
          <p>
            One inbox for drivers, desk accounts, and partners — search by name, handle, or
            reference, then open the thread.
          </p>
        </div>
      </div>
    </DriverShell>
  );
}

export function ChatThreadPage({ contactId }: { contactId: string }) {
  const { threads, unread, sendChat, markChatRead, deleteMessage, vehicles, assignments } =
    useDriverState();
  const contacts = useChatContacts();
  const contact = contacts.find((item) => item.id === contactId);
  const [draft, setDraft] = useState("");
  const [photo, setPhoto] = useState("");
  const [photoError, setPhotoError] = useState("");
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const body = useRef<HTMLDivElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);
  const galleryInput = useRef<HTMLInputElement>(null);

  const messages = threads[contactId] ?? [];
  const unreadForContact = unread[contactId] ?? 0;
  const vehicle = contact ? vehicles.find((item) => item.driverId === contact.id) : undefined;
  const onTrip = assignments.some(
    (assignment) => assignment.driverId === contactId && assignment.status === "active",
  );

  useEffect(() => {
    if (unreadForContact) markChatRead(contactId);
  }, [contactId, unreadForContact, markChatRead]);

  useEffect(() => {
    setPendingDelete(null);
  }, [contactId]);

  useEffect(() => {
    const element = body.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [messages.length, contactId]);

  if (!contact) {
    return (
      <DriverShell>
        <div className="empty-state">
          <MessageCircle />
          <h3>Conversation not found</h3>
          <p>This account is not in your inbox.</p>
          <Button asChild>
            <Link to="/chat">Back to inbox</Link>
          </Button>
        </div>
      </DriverShell>
    );
  }

  const quickReplies =
    contact.kind === "driver"
      ? ["Share your ETA", "Cash handover at 18:00", "Please call me"]
      : contact.kind === "client"
        ? ["Booking is confirmed", "I will send the quote", "Can we move the date?"]
        : contact.kind === "supplier"
          ? ["Send the invoice", "Use the company account", "When is delivery?"]
          : ["Thanks, noted", "Send the details", "Can you confirm?"];

  function attachPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setPhotoError("Choose a photo (JPEG, PNG, or HEIC image).");
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setPhotoError("Keep the photo under 3 MB.");
      return;
    }
    setPhotoError("");
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setPhoto(reader.result);
    };
    reader.readAsDataURL(file);
  }

  function send(text: string, image?: string) {
    const clean = text.trim();
    if (!clean && !image) return;
    sendChat(contactId, clean, image);
    setDraft("");
    setPhoto("");
    setPhotoError("");
  }

  return (
    <DriverShell>
      <div className="inbox-layout has-thread">
        <ChatInbox selectedId={contactId} />
        <section className="chat-thread">
          <header className="chat-thread-head">
            <Link to="/chat" className="chat-back" aria-label="Back to inbox">
              <ArrowLeft />
            </Link>
            <span className={`contact-avatar kind-${contact.kind}`}>
              {contact.photo ? (
                <img src={contact.photo} alt={`${contact.name} logo`} />
              ) : (
                initialsOf(contact.name)
              )}
              <span className={`presence ${contact.online ? "on" : ""}`} />
            </span>
            <div className="chat-thread-id">
              <div>
                <h2>{contact.name}</h2>
                <Tag tone={kindTone[contact.kind]}>{kindLabel[contact.kind]}</Tag>
              </div>
              <p>
                {contact.handle} · {contact.ref} · {contact.label}
              </p>
            </div>
            <div className="chat-thread-actions">
              {contact.kind === "driver" && vehicle && onTrip && (
                <Button size="icon" variant="outline" asChild>
                  <Link
                    to="/track/$vehicleId"
                    params={{ vehicleId: vehicle.id }}
                    aria-label={`Track ${contact.name}`}
                  >
                    <Navigation />
                  </Link>
                </Button>
              )}
              {/^[+\d]/.test(contact.phone) && (
                <Button size="icon" variant="outline" asChild>
                  <a href={`tel:${contact.phone}`} aria-label={`Call ${contact.name}`}>
                    <Phone />
                  </a>
                </Button>
              )}
            </div>
          </header>

          <div className="chat-thread-body" ref={body}>
            {messages.length ? (
              messages.map((message, index) => {
                const label = dayLabel(message.at);
                const previous = index > 0 ? dayLabel(messages[index - 1]!.at) : null;
                return (
                  <Fragment key={message.id}>
                    {label !== previous && <div className="chat-date">{label}</div>}
                    <div className={`chat-message ${message.mine ? "mine" : ""}`}>
                      {!message.mine && (
                        <span className="chat-sender">{contact.name.split(" ")[0]}</span>
                      )}
                      <div
                        className={`message-bubble ${message.mine ? "sent" : ""} ${
                          message.image ? "has-photo" : ""
                        }`}
                      >
                        {message.image && (
                          <img
                            className="chat-photo"
                            src={message.image}
                            alt={`Photo from ${message.mine ? "you" : contact.name}`}
                          />
                        )}
                        {message.text && <span>{message.text}</span>}
                      </div>
                      <span className="chat-meta">
                        {message.mine ? (
                          <>
                            {message.at}
                            <Check />
                            <button
                              type="button"
                              className="chat-delete"
                              title="Delete message"
                              aria-label={`Delete message sent at ${message.at}`}
                              onClick={() => setPendingDelete(message.id)}
                            >
                              <Trash2 />
                            </button>
                          </>
                        ) : (
                          message.at
                        )}
                      </span>
                    </div>
                  </Fragment>
                );
              })
            ) : (
              <div className="chat-empty">
                <MessageCircle />
                <strong>No messages yet</strong>{" "}
                <small>Send the first message or use a quick reply.</small>
              </div>
            )}
            <div className="chat-quick">
              <span>Quick replies</span>
              <div className="quick-replies">
                {quickReplies.map((text) => (
                  <Button key={text} variant="outline" size="sm" onClick={() => send(text)}>
                    {text}
                  </Button>
                ))}
              </div>
            </div>
          </div>

          <form
            className="message-form chat-composer"
            onSubmit={(event) => {
              event.preventDefault();
              send(draft, photo || undefined);
            }}
          >
            {photo && (
              <div className="chat-attachment">
                <img src={photo} alt="Attachment preview" />
                <span>
                  <strong>Photo ready</strong> <small>Sent with your message.</small>
                </span>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label="Remove photo"
                  onClick={() => setPhoto("")}
                >
                  <X />
                </Button>
              </div>
            )}
            {photoError && (
              <p className="chat-attachment-error" role="alert">
                {photoError}
              </p>
            )}
            <div className="chat-composer-row">
              <input
                ref={cameraInput}
                type="file"
                accept="image/*"
                capture="environment"
                className="evidence-input"
                aria-label="Take a photo"
                onChange={attachPhoto}
              />
              <input
                ref={galleryInput}
                type="file"
                accept="image/*"
                className="evidence-input"
                aria-label="Upload a photo"
                onChange={attachPhoto}
              />
              <Button
                type="button"
                size="icon"
                variant="outline"
                aria-label="Take a photo"
                onClick={() => cameraInput.current?.click()}
              >
                <Camera />
              </Button>
              <Button
                type="button"
                size="icon"
                variant="outline"
                aria-label="Upload a photo"
                onClick={() => galleryInput.current?.click()}
              >
                <ImagePlus />
              </Button>
              <Input
                aria-label="Message"
                maxLength={2000}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder={`Message ${contact.name.split(" ")[0]}…`}
              />
              <Button size="icon" aria-label="Send message" disabled={!draft.trim() && !photo}>
                <Send />
              </Button>
            </div>
          </form>

          {pendingDelete && (
            <ConfirmDialog
              title="Delete message"
              description="This removes the message from the thread in this workspace."
              confirmLabel="Delete message"
              onConfirm={() => {
                deleteMessage(contactId, pendingDelete);
                setPendingDelete(null);
              }}
              onClose={() => setPendingDelete(null)}
            />
          )}
        </section>
      </div>
    </DriverShell>
  );
}
