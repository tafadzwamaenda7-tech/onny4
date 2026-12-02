import { useState } from "react";
import {
  Banknote,
  Check,
  ChevronRight,
  CircleAlert,
  Clock3,
  Flame,
  Gauge,
  MapPin,
  Navigation,
  Pause,
  Play,
  ShieldCheck,
  Star,
  Target,
  Timer,
  TrendingUp,
  Wallet,
  X,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useDriverState } from "@/components/driver-state";
import { AttachmentLink, EvidencePicker } from "@/components/evidence-picker";
import { Choice, Field, Panel, Tag } from "@/components/ops-ui";
import { TileMap } from "@/components/tile-map";
import { destinations, longHaulDestinations } from "@/lib/driver-sample";
import { money, SAMPLE_TODAY } from "@/lib/fleet-sample";
import {
  activityFor,
  cashoutReference,
  completedRidesFor,
  driverBalance,
  driverVerificationKinds,
  instantPayFee,
  liveRidesFor,
  offeredRidesFor,
  questProgress,
  rideCommission,
  rideGross,
  rideNet,
  verificationProgress,
  type CashoutMethod,
  type DriverVerification,
  type DriverVerificationKind,
  type RideOffer,
} from "@/lib/rides";
import { HARARE_CBD, routePlaceOptions } from "@/lib/road-route";

type Tone = "success" | "warn";
export type RideNotify = (tone: Tone, text: string) => void;

function riderInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function shortDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

const declineReasons = [
  "Pickup too far away",
  "Drop-off is behind me",
  "Too much traffic on this route",
  "Rider rating too low",
  "Finishing a pit stop",
];

export function RideOfferCard({ offer, notify }: { offer: RideOffer; notify: RideNotify }) {
  const { acceptRide, declineRide } = useDriverState();
  const [declineOpen, setDeclineOpen] = useState(false);
  const [reason, setReason] = useState(declineReasons[0] ?? "Pickup too far away");
  const [error, setError] = useState("");

  const gross = rideGross(offer);
  const net = rideNet(offer);

  function accept() {
    const result = acceptRide(offer.id);
    if (!result.ok) {
      notify("warn", result.error);
      return;
    }
    notify(
      "success",
      `Ride accepted. Pick up ${offer.riderName} at ${offer.pickupDetail.toLowerCase()}.`,
    );
  }

  function decline() {
    const result = declineRide(offer.id, reason);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setDeclineOpen(false);
    notify("warn", `Offer declined — ${reason.toLowerCase()}. Dispatch can send another.`);
  }

  return (
    <article className="ride-offer" aria-label={`Ride offer from ${offer.riderName}`}>
      <div className="ride-offer-top">
        <span className="ride-rider-mark" aria-hidden="true">
          {riderInitials(offer.riderName)}
        </span>
        <span className="ride-rider-copy">
          <strong>{offer.riderName}</strong>{" "}
          <small>
            <Star aria-hidden="true" />
            {offer.riderRating === null ? "New rider" : offer.riderRating.toFixed(1)} ·{" "}
            {offer.riderTrips} trips · {offer.payment}
          </small>
        </span>
        <Tag tone={offer.surge > 1 ? "warn" : "neutral"}>
          {offer.surge > 1 ? `Surge x${offer.surge.toFixed(2)}` : "Standard fare"}
        </Tag>
      </div>

      <div className="ride-route" aria-label="Pickup and drop-off">
        <span className="ride-route-rail" aria-hidden="true">
          <span />
          <span />
        </span>
        <div className="ride-route-stop">
          <small>
            <MapPin aria-hidden="true" /> Pickup · {offer.pickupKm.toFixed(1)} km away
          </small>
          <strong>{offer.pickup}</strong>
          <span>{offer.pickupDetail}</span>
        </div>
        <div className="ride-route-stop">
          <small>
            <Navigation aria-hidden="true" /> Drop-off
          </small>
          <strong>{offer.dropoff}</strong>
          <span>{offer.dropoffDetail}</span>
        </div>
      </div>

      <div className="ride-offer-stats">
        <div>
          <span>
            <Gauge aria-hidden="true" /> Trip
          </span>
          <strong>
            {offer.distanceKm.toFixed(1)} km · {offer.minutes} min
          </strong>
        </div>
        <div>
          <span>
            <Wallet aria-hidden="true" /> You earn
          </span>
          <strong>{money(net)}</strong>
          <small>
            {money(gross)} fare · {money(rideCommission(offer))} company
          </small>
        </div>
        <div>
          <span>
            <ShieldCheck aria-hidden="true" /> At pickup
          </span>
          <strong>Rider PIN</strong>
          <small>Ask before the trip starts</small>
        </div>
      </div>

      {offer.note && <p className="ride-offer-note">{offer.note}</p>}

      <div className="ride-offer-actions">
        <Button onClick={accept}>
          <Check />
          Accept ride
        </Button>
        <Button variant="outline" onClick={() => setDeclineOpen(true)}>
          <X />
          Decline
        </Button>
      </div>

      <Dialog open={declineOpen} onOpenChange={(value) => !value && setDeclineOpen(false)}>
        <DialogContent>
          <DialogTitle>Decline this ride?</DialogTitle>
          <DialogDescription>
            {offer.riderName} waits for another driver. Dispatch sees the reason so it can route the
            next offer better.
          </DialogDescription>
          <Choice
            label="Reason for declining"
            value={reason}
            onChange={setReason}
            options={declineReasons.map((item) => ({ value: item, label: item }))}
          />
          {error && <p className="form-error">{error}</p>}
          <div className="dialog-actions">
            <Button variant="outline" onClick={() => setDeclineOpen(false)}>
              Keep offer
            </Button>
            <Button variant="destructive" onClick={decline}>
              <X />
              Decline offer
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </article>
  );
}

export function ActiveRideCard({ offer, notify }: { offer: RideOffer; notify: RideNotify }) {
  const { arriveRide, startRide, completeRide } = useDriverState();
  const [pinOpen, setPinOpen] = useState(false);
  const [pin, setPin] = useState("");
  const [completeOpen, setCompleteOpen] = useState(false);
  const [stars, setStars] = useState(5);
  const [blockRider, setBlockRider] = useState(false);
  const [error, setError] = useState("");

  const stage = offer.status === "accepted" ? 0 : offer.status === "arrived" ? 1 : 2;

  function arrive() {
    const result = arriveRide(offer.id);
    if (!result.ok) {
      notify("warn", result.error);
      return;
    }
    notify("success", `Arrival confirmed at ${offer.pickup}. Ask the rider for the 4-digit PIN.`);
  }

  function start() {
    const result = startRide(offer.id, pin);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setPinOpen(false);
    setPin("");
    setError("");
    notify("success", `Ride started to ${offer.dropoff}. Drive safely.`);
  }

  function complete() {
    const result = completeRide(offer.id, stars, blockRider);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setCompleteOpen(false);
    setBlockRider(false);
    setStars(5);
    setError("");
    notify(
      "success",
      `Trip complete. ${money(rideNet(offer))} added to your balance and quest progress updated.`,
    );
  }

  return (
    <article className="ride-active" aria-label={`Active ride with ${offer.riderName}`}>
      <div className="ride-active-head">
        <span>
          <Tag tone={offer.status === "active" ? "success" : "info"}>
            {offer.status === "active" ? "On trip" : "Accepted"}
          </Tag>{" "}
          <strong>
            {offer.riderName} · {offer.payment}
          </strong>
          <small>
            {offer.id} · {offer.distanceKm.toFixed(1)} km · {offer.minutes} min ·{" "}
            {money(rideNet(offer))} net
          </small>
        </span>
        <span className="ride-active-code">
          <ShieldCheck aria-hidden="true" />
          PIN at pickup
        </span>
      </div>

      <ol className="ride-steps" aria-label="Ride progress">
        {["Accepted", "At pickup", "On trip"].map((label, index) => (
          <li
            className={index < stage ? "done" : index === stage ? "now" : "next"}
            key={label}
            aria-current={index === stage ? "step" : undefined}
          >
            <span className="ride-step-dot" aria-hidden="true">
              {index < stage ? <Check /> : index + 1}
            </span>
            {label}
          </li>
        ))}
      </ol>

      <div className="ride-route">
        <span className="ride-route-rail" aria-hidden="true">
          <span />
          <span />
        </span>
        <div className="ride-route-stop">
          <small>
            <MapPin aria-hidden="true" /> Pickup
          </small>
          <strong>{offer.pickup}</strong>
          <span>{offer.pickupDetail}</span>
        </div>
        <div className="ride-route-stop">
          <small>
            <Navigation aria-hidden="true" /> Drop-off
          </small>
          <strong>{offer.dropoff}</strong>
          <span>{offer.dropoffDetail}</span>
        </div>
      </div>

      <div className="ride-active-actions">
        {offer.status === "accepted" && (
          <Button onClick={arrive}>
            <MapPin />I am at the pickup
          </Button>
        )}
        {offer.status === "arrived" && (
          <Button onClick={() => setPinOpen(true)}>
            <Play />
            Start with rider PIN
          </Button>
        )}
        {offer.status === "active" && (
          <Button onClick={() => setCompleteOpen(true)}>
            <Check />
            Complete ride
          </Button>
        )}
        <span className="ride-active-hint">
          <Clock3 aria-hidden="true" />
          {offer.status === "accepted"
            ? "Confirm the exact pickup with the rider before they get in."
            : offer.status === "arrived"
              ? "Only start when the rider gives you the 4-digit PIN."
              : "Collect the fare, then complete so your balance updates."}
        </span>
      </div>

      <Dialog open={pinOpen} onOpenChange={(value) => !value && setPinOpen(false)}>
        <DialogContent>
          <DialogTitle>Start ride with the rider PIN</DialogTitle>
          <DialogDescription>
            Ask {offer.riderName} for the 4-digit PIN shown in their app. It confirms the right
            rider is in the right taxi.
          </DialogDescription>
          <Field label="Rider PIN">
            <Input
              value={pin}
              inputMode="numeric"
              maxLength={4}
              autoComplete="one-time-code"
              placeholder="••••"
              onChange={(event) => {
                setPin(event.target.value.replace(/\D/g, ""));
                setError("");
              }}
            />
          </Field>
          <p className="muted-copy">
            Demo rider app PIN: <strong>{offer.pickupCode}</strong>
          </p>
          {error && <p className="form-error">{error}</p>}
          <div className="dialog-actions">
            <Button variant="outline" onClick={() => setPinOpen(false)}>
              Not yet
            </Button>
            <Button disabled={pin.length !== 4} onClick={start}>
              <Play />
              Start trip
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={completeOpen} onOpenChange={(value) => !value && setCompleteOpen(false)}>
        <DialogContent>
          <DialogTitle>Complete ride · {offer.riderName}</DialogTitle>
          <DialogDescription>
            Rate the rider and choose whether to block future matches. The fare is added to your
            balance once completed.
          </DialogDescription>
          <div className="ride-rate" role="radiogroup" aria-label="Rate the rider">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                type="button"
                key={value}
                role="radio"
                aria-checked={stars === value}
                aria-label={`${value} star${value === 1 ? "" : "s"}`}
                className={stars >= value ? "on" : ""}
                onClick={() => setStars(value)}
              >
                <Star aria-hidden="true" />
              </button>
            ))}
            <strong>{stars}.0</strong>
          </div>
          <label className="ride-block-toggle">
            <span>
              <strong>Block this rider</strong>{" "}
              <small>Future offers will not match you again.</small>
            </span>
            <Switch
              checked={blockRider}
              onCheckedChange={setBlockRider}
              aria-label="Block this rider from future rides"
            />
          </label>
          {error && <p className="form-error">{error}</p>}
          <div className="dialog-actions">
            <Button variant="outline" onClick={() => setCompleteOpen(false)}>
              Keep trip open
            </Button>
            <Button onClick={complete}>
              <Check />
              Complete &amp; collect
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </article>
  );
}

export function RideOffersPanel({ notify }: { notify: RideNotify }) {
  const {
    driver,
    rides,
    continuousRides,
    requestRideOffer,
    setContinuousRides,
    pitStops,
    destinationModes,
  } = useDriverState();
  const [error, setError] = useState("");

  if (!driver) return null;

  const offered = offeredRidesFor(driver.id, rides);
  const live = liveRidesFor(driver.id, rides);
  const mode = destinationModes.find((item) => item.driverId === driver.id);
  const pitStop = pitStops.find((item) => item.driverId === driver.id);
  const continuous = continuousRides[driver.id] ?? false;
  const online = driver.status === "online";

  function request() {
    const result = requestRideOffer(driver!.id);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError("");
    notify(
      "success",
      mode?.active
        ? `New offer matched to your destination mode for ${mode.destination}.`
        : "New rider offer received. Check the exact pickup and drop-off before accepting.",
    );
  }

  return (
    <Panel
      title="Ride offers"
      subtitle={
        mode?.active
          ? `Destination mode: ${mode.destination} · arrive by ${mode.arriveBy}`
          : "Exact pickup and drop-off before you accept"
      }
      action={
        <Tag tone={offered.length ? "warn" : online ? "success" : "neutral"}>
          {offered.length ? `${offered.length} waiting` : online ? "Listening" : "Offline"}
        </Tag>
      }
    >
      {pitStop?.active && (
        <div className="ride-paused">
          <Pause aria-hidden="true" />
          <span>
            <strong>Pit stop</strong> <small>{pitStop.reason} · no new offers</small>
          </span>
        </div>
      )}

      <div className="ride-mode-row">
        <label className="ride-block-toggle">
          <span>
            <strong>Continuous rides</strong>{" "}
            <small>Queue the next offer as soon as you drop off.</small>
          </span>
          <Switch
            checked={continuous}
            onCheckedChange={(value) => {
              const result = setContinuousRides(driver.id, value);
              if (!result.ok) setError(result.error);
            }}
            aria-label="Queue the next ride after drop-off"
          />
        </label>
        <Button size="sm" variant="outline" onClick={request} disabled={!online || pitStop?.active}>
          <Zap />
          Check for rides
        </Button>
      </div>

      {error && <p className="form-error">{error}</p>}

      {live.map((ride) => (
        <ActiveRideCard key={ride.id} offer={ride} notify={notify} />
      ))}

      {!live.length && offered.length > 0 && (
        <div className="ride-offer-stack">
          {offered.map((offer) => (
            <RideOfferCard key={offer.id} offer={offer} notify={notify} />
          ))}
        </div>
      )}

      {!live.length && !offered.length && (
        <div className="ride-empty">
          <Navigation aria-hidden="true" />
          <h3>No offers right now</h3>
          <p>
            {online
              ? "You are online. Check again or wait for dispatch to send the next rider."
              : "Go online to receive rider offers."}
          </p>
        </div>
      )}
    </Panel>
  );
}

export function SurgeMapPanel() {
  const { surgeZones } = useDriverState();
  const peak = [...surgeZones].sort((a, b) => b.multiplier - a.multiplier)[0];

  return (
    <Panel
      title="Demand &amp; surge"
      subtitle="Live rider demand around Harare"
      action={
        <Tag tone="warn">
          <Flame aria-hidden="true" /> Peak x{peak?.multiplier.toFixed(2) ?? "1.00"}
        </Tag>
      }
    >
      <div className="surge-layout">
        <div className="surge-map-wrap">
          <TileMap
            center={HARARE_CBD}
            zoom={12}
            className="surge-map"
            ariaLabel="Map of rider demand and surge zones around Harare"
          >
            {(project) =>
              surgeZones.map((zone) => {
                const point = project({ lat: zone.lat, lng: zone.lng });
                const diameter = 64 + zone.multiplier * 46;
                return (
                  <span
                    className={`surge-blob ${zone.demand}`}
                    key={zone.id}
                    style={{
                      left: point.x - diameter / 2,
                      top: point.y - diameter / 2,
                      width: diameter,
                      height: diameter,
                    }}
                  >
                    <b>x{zone.multiplier.toFixed(2)}</b>
                    <small>{zone.name}</small>
                  </span>
                );
              })
            }
          </TileMap>
        </div>
        <div className="surge-list">
          {surgeZones.map((zone) => (
            <div className={`surge-row ${zone.demand}`} key={zone.id}>
              <span>
                <strong>{zone.name}</strong> <small>{zone.note}</small>
              </span>
              <span className="surge-multiplier">x{zone.multiplier.toFixed(2)}</span>
            </div>
          ))}
          <p className="surge-note">
            Surge is already included in the fare shown on every offer. Higher demand zones pay more
            per trip.
          </p>
        </div>
      </div>
    </Panel>
  );
}

export function DestinationModePanel({ notify }: { notify: RideNotify }) {
  const { driver, destinationModes, setDestinationMode, clearDestinationMode } = useDriverState();
  const [open, setOpen] = useState(false);
  const [destination, setDestination] = useState<string>(destinations[0]?.name ?? "Avondale");
  const [arriveBy, setArriveBy] = useState("18:30");
  const [error, setError] = useState("");

  if (!driver) return null;
  const mode = destinationModes.find((item) => item.driverId === driver.id);
  const placeOptions = [...destinations, ...longHaulDestinations].map((item) => item.name);

  function save() {
    const result = setDestinationMode(driver!.id, destination, arriveBy);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setOpen(false);
    setError("");
    notify(
      "success",
      `Destination mode on for ${destination}. Offers now match your route home by ${arriveBy}.`,
    );
  }

  function clear() {
    const result = clearDestinationMode(driver!.id);
    if (!result.ok) {
      notify("warn", result.error);
      return;
    }
    notify("warn", "Destination mode off. Every rider offer can reach you again.");
  }

  return (
    <Panel
      title="Destination mode"
      subtitle="Only get rides heading your way"
      action={<Tag tone={mode?.active ? "success" : "neutral"}>{mode?.active ? "On" : "Off"}</Tag>}
    >
      {mode?.active ? (
        <div className="destination-live">
          <span className="destination-icon" aria-hidden="true">
            <Navigation />
          </span>
          <span>
            <strong>{mode.destination}</strong>{" "}
            <small>
              Arrive by {mode.arriveBy} · {mode.usesToday}/2 destinations used today
            </small>
          </span>
          <Button size="sm" variant="outline" onClick={clear}>
            Turn off
          </Button>
        </div>
      ) : (
        <div className="destination-off">
          <p>
            Set where you are heading and the last time you need to arrive. Dispatch only sends
            rides that end near that route.
          </p>
          <Button size="sm" onClick={() => setOpen(true)}>
            <Target />
            Set destination
          </Button>
        </div>
      )}

      <Dialog open={open} onOpenChange={(value) => !value && setOpen(false)}>
        <DialogContent>
          <DialogTitle>Destination mode</DialogTitle>
          <DialogDescription>
            Choose the suburb or city you are heading to and when you need to arrive. You get two
            new destinations a day.
          </DialogDescription>
          <Field label="Heading to">
            <Choice
              label="Destination"
              value={destination}
              onChange={setDestination}
              options={placeOptions.map((place) => ({ value: place, label: place }))}
            />
          </Field>
          <Field label="Arrive by">
            <Input
              type="time"
              value={arriveBy}
              onChange={(event) => {
                setArriveBy(event.target.value);
                setError("");
              }}
            />
          </Field>
          {error && <p className="form-error">{error}</p>}
          <div className="dialog-actions">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={save}>
              <Navigation />
              Turn on destination mode
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Panel>
  );
}

const pitStopReasons = ["Fuel stop", "Meal break", "Restroom", "Vehicle check", "Personal errand"];

export function PitStopPanel({ notify }: { notify: RideNotify }) {
  const { driver, pitStops, setPitStop } = useDriverState();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState(pitStopReasons[0] ?? "Fuel stop");
  const [error, setError] = useState("");

  if (!driver) return null;
  const pitStop = pitStops.find((item) => item.driverId === driver.id);

  function start() {
    const result = setPitStop(driver!.id, true, reason);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setOpen(false);
    setError("");
    notify("warn", `Pit stop started — ${reason.toLowerCase()}. New offers are paused.`);
  }

  function end() {
    const result = setPitStop(driver!.id, false, "");
    if (!result.ok) {
      notify("warn", result.error);
      return;
    }
    notify("success", "Pit stop ended. You are taking rider offers again.");
  }

  return (
    <Panel
      title="Pit stop"
      subtitle="Pause rides without going offline"
      action={
        <Tag tone={pitStop?.active ? "warn" : "neutral"}>
          {pitStop?.active ? "Paused" : "Ready"}
        </Tag>
      }
    >
      {pitStop?.active ? (
        <div className="pit-live">
          <Pause aria-hidden="true" />
          <span>
            <strong>{pitStop.reason}</strong>{" "}
            <small>Started {pitStop.startedAt} · offers paused</small>
          </span>
          <Button size="sm" onClick={end}>
            <Play />
            End pit stop
          </Button>
        </div>
      ) : (
        <div className="destination-off">
          <p>Fuel, food, or a quick check without losing your place in the queue.</p>
          <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
            <Pause />
            Start pit stop
          </Button>
        </div>
      )}

      <Dialog open={open} onOpenChange={(value) => !value && setOpen(false)}>
        <DialogContent>
          <DialogTitle>Start a pit stop</DialogTitle>
          <DialogDescription>
            Dispatch holds new rider offers until you end the pause. Your live trip is not affected.
          </DialogDescription>
          <Choice
            label="What are you doing?"
            value={reason}
            onChange={setReason}
            options={pitStopReasons.map((item) => ({ value: item, label: item }))}
          />
          {error && <p className="form-error">{error}</p>}
          <div className="dialog-actions">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={start}>
              <Pause />
              Pause offers
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Panel>
  );
}

export function QuestsPanel() {
  const { quests } = useDriverState();

  return (
    <Panel
      title="Quests &amp; bonuses"
      subtitle="Extra pay for the rides you complete today"
      action={<Tag tone="info">{quests.length} active</Tag>}
    >
      <div className="quest-list">
        {quests.map((quest) => {
          const percent = questProgress(quest);
          const done = percent >= 100;
          return (
            <div className={`quest-row ${done ? "done" : ""}`} key={quest.id}>
              <span className="quest-icon" aria-hidden="true">
                {done ? <Check /> : <Target />}
              </span>
              <span className="quest-copy">
                <strong>{quest.title}</strong> <small>{quest.detail}</small>
                <span
                  className="quest-bar"
                  role="progressbar"
                  aria-label={`${quest.title}: ${percent}% complete`}
                  aria-valuenow={percent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <span style={{ width: `${percent}%` }} />
                </span>
                <small>
                  {quest.unit === "usd"
                    ? `${money(quest.progress)} of ${money(quest.target)}`
                    : `${Math.round(quest.progress)} of ${quest.target} rides`}{" "}
                  · ends {shortDate(quest.endsOn)}
                </small>
              </span>
              <span className="quest-reward">
                <strong>{money(quest.reward)}</strong>
                <small>{done ? "earned" : "bonus"}</small>
              </span>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

export function ActivityPanel() {
  const { driver, rides } = useDriverState();
  if (!driver) return null;
  const activity = activityFor(driver.id, rides);

  return (
    <Panel
      title="Activity score"
      subtitle="Acceptance, cancellations, and rider ratings"
      action={<Tag tone={activity.score >= 80 ? "success" : "warn"}>{activity.score}/100</Tag>}
    >
      <div className="activity-hero">
        <span className="activity-score" aria-hidden="true">
          {activity.score}
          <small>/100</small>
        </span>
        <span>
          <strong>
            {activity.score >= 85
              ? "Priority driver"
              : activity.score >= 70
                ? "Good standing"
                : "Needs attention"}
          </strong>
          <small>
            {activity.completed} completed · {activity.cancelled} cancelled ·{" "}
            {activity.rating ? `${activity.rating.toFixed(1)} rating` : "no ratings yet"}
          </small>
        </span>
      </div>
      <div className="activity-grid">
        <div>
          <span>Acceptance</span>
          <strong>{activity.acceptanceRate}%</strong>
        </div>
        <div>
          <span>Cancellation</span>
          <strong>{activity.cancellationRate}%</strong>
        </div>
        <div>
          <span>Rider rating</span>
          <strong>{activity.rating ? activity.rating.toFixed(1) : "—"}</strong>
        </div>
      </div>
    </Panel>
  );
}

export function BalancePanel({ notify }: { notify: RideNotify }) {
  const { driver, rides, cashouts, requestCashout } = useDriverState();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<CashoutMethod>("EcoCash");
  const [error, setError] = useState("");

  if (!driver) return null;
  const balance = driverBalance(rides, cashouts, driver.id);
  const pending = cashouts.find((item) => item.driverId === driver.id && item.status === "pending");
  const history = cashouts.filter((item) => item.driverId === driver.id);
  const fee = instantPayFee(Number(amount) || 0);
  const availableFee = instantPayFee(balance.balance);
  const canCashOut = balance.balance > availableFee;

  function request() {
    const value = Number(amount);
    const result = requestCashout(driver!.id, value, method);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setOpen(false);
    setAmount("");
    setError("");
    notify(
      "success",
      `Cashout ${result.id} sent to accounting for approval. ${money(value)} to ${cashoutReference({ id: result.id, driverId: driver!.id, amount: value, fee, method, requestedOn: SAMPLE_TODAY, status: "pending" })}.`,
    );
  }

  return (
    <Panel
      title="Driver balance"
      subtitle="Digital fares minus cash commission and cashouts"
      action={
        <Tag tone={balance.balance > 0 ? "success" : "neutral"}>{money(balance.balance)}</Tag>
      }
    >
      <div className="balance-hero">
        <span>
          <small>Available to cash out</small>
          <strong>{money(balance.balance)}</strong>
          <small>
            {money(balance.digital)} digital · {money(balance.cashCommission)} cash commission
          </small>
        </span>
        <Button
          disabled={!canCashOut || Boolean(pending)}
          onClick={() => {
            setAmount(balance.balance.toFixed(2));
            setOpen(true);
            setError("");
          }}
        >
          <Banknote />
          Cash out
        </Button>
      </div>

      {pending && (
        <div className="cashout-pending">
          <Clock3 aria-hidden="true" />
          <span>
            <strong>{money(pending.amount)} waiting for approval</strong>{" "}
            <small>
              {pending.id} · {pending.method} · fee {money(pending.fee)} · accounting must approve
            </small>
          </span>
          <Tag tone="warn">Pending</Tag>
        </div>
      )}

      <div className="cashout-history">
        {history.slice(0, 4).map((item) => (
          <div className="cashout-row" key={item.id}>
            <span>
              <strong>{money(item.amount)}</strong>{" "}
              <small>
                {item.method} · {shortDate(item.requestedOn)} · fee {money(item.fee)}
              </small>
              {item.note && <small>{item.note}</small>}
            </span>
            <Tag
              tone={
                item.status === "paid" ? "success" : item.status === "rejected" ? "danger" : "warn"
              }
            >
              {item.status}
            </Tag>
          </div>
        ))}
        {!history.length && <p className="muted-copy">No cashouts requested yet.</p>}
      </div>

      <Dialog open={open} onOpenChange={(value) => !value && setOpen(false)}>
        <DialogContent>
          <DialogTitle>Instant cashout</DialogTitle>
          <DialogDescription>
            Money only moves after accounting approves. The fee is taken from the amount requested.
          </DialogDescription>
          <Field label="Amount (USD)" hint={`Available ${money(balance.balance)}`}>
            <Input
              inputMode="decimal"
              value={amount}
              onChange={(event) => {
                setAmount(event.target.value.replace(/[^\d.]/g, ""));
                setError("");
              }}
            />
          </Field>
          <Field label="Paid to">
            <Choice
              label="Cashout method"
              value={method}
              onChange={(value) => setMethod(value as CashoutMethod)}
              options={[
                { value: "EcoCash", label: "EcoCash · •••• 4412" },
                { value: "Bank transfer", label: "CBZ bank · •••• 4821" },
              ]}
            />
          </Field>
          <div className="cashout-fee">
            <span>Instant fee</span>
            <strong>{money(fee)}</strong>
            <small>You receive {money(Math.max(0, (Number(amount) || 0) - fee))}</small>
          </div>
          {error && <p className="form-error">{error}</p>}
          <div className="dialog-actions">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button disabled={!(Number(amount) > fee)} onClick={request}>
              <Banknote />
              Request cashout
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Panel>
  );
}

export function CashoutApprovalsPanel({ notify }: { notify: RideNotify }) {
  const { cashouts, drivers, decideCashout } = useDriverState();
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  const pending = cashouts.filter((item) => item.status === "pending");
  const total = pending.reduce((sum, item) => sum + item.amount, 0);

  function pay(id: string) {
    const result = decideCashout(id, "paid");
    notify(result.ok ? "success" : "warn", result.ok ? `Cashout ${id} paid.` : result.error);
  }

  function reject() {
    if (!rejecting) return;
    const result = decideCashout(rejecting, "rejected", note);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setRejecting(null);
    setNote("");
    setError("");
    notify("warn", `Cashout ${rejecting} rejected. The driver sees your note.`);
  }

  return (
    <Panel
      title="Instant cashouts"
      subtitle="Accounting approves before any money leaves"
      action={
        <Tag tone={pending.length ? "warn" : "success"}>
          {pending.length ? `${pending.length} · ${money(total)}` : "Clear"}
        </Tag>
      }
    >
      {pending.length ? (
        <div className="cashout-queue">
          {pending.map((item) => {
            const driver = drivers.find((entry) => entry.id === item.driverId);
            return (
              <div className="cashout-row" key={item.id}>
                <span>
                  <strong>{driver?.name ?? item.driverId}</strong>{" "}
                  <small>
                    {item.id} · {item.method} · fee {money(item.fee)} ·{" "}
                    {shortDate(item.requestedOn)}
                  </small>
                </span>
                <span className="cashout-amount">{money(item.amount)}</span>
                <div className="approval-actions">
                  <Button size="sm" onClick={() => pay(item.id)}>
                    <Check />
                    Pay
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setRejecting(item.id);
                      setNote("");
                      setError("");
                    }}
                  >
                    <X />
                    Reject
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="empty-state compact">
          <Banknote />
          <h3>No cashouts waiting</h3>
          <p>Driver requests appear here before any payout is released.</p>
        </div>
      )}

      <Dialog open={rejecting !== null} onOpenChange={(value) => !value && setRejecting(null)}>
        <DialogContent>
          <DialogTitle>Reject cashout {rejecting}</DialogTitle>
          <DialogDescription>
            Tell the driver what needs fixing. The amount stays on their balance.
          </DialogDescription>
          <Textarea
            aria-label="Rejection reason"
            value={note}
            placeholder="The cash hand-in is still outstanding…"
            onChange={(event) => {
              setNote(event.target.value);
              setError("");
            }}
          />
          {error && <p className="form-error">{error}</p>}
          <div className="dialog-actions">
            <Button variant="outline" onClick={() => setRejecting(null)}>
              Cancel
            </Button>
            <Button variant="destructive" disabled={!note.trim()} onClick={reject}>
              <X />
              Reject cashout
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Panel>
  );
}

export function VerificationPanel({
  driverId,
  driverName,
  notify,
}: {
  driverId: string;
  driverName: string;
  notify: RideNotify;
}) {
  const { driverVerifications, submitDriverVerification, removeDriverVerification } =
    useDriverState();
  const [open, setOpen] = useState(false);
  const records = driverVerifications.filter((item) => item.driverId === driverId);
  const progress = verificationProgress(records);
  const missing = driverVerificationKinds.find(
    (kind) => !records.some((item) => item.kind === kind && item.status !== "rejected"),
  );
  const [kind, setKind] = useState<DriverVerificationKind>(
    missing ?? driverVerificationKinds[0] ?? "Zimbabwe national ID",
  );
  const [expiry, setExpiry] = useState("2028-12-31");
  const [fileName, setFileName] = useState("");
  const [file, setFile] = useState("");
  const [error, setError] = useState("");

  function submit() {
    const result = submitDriverVerification(driverId, kind, fileName, expiry, file || undefined);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setOpen(false);
    setFileName("");
    setFile("");
    setError("");
    notify("success", `${kind} uploaded for ${driverName}. It waits for verification review.`);
  }

  function remove(record: DriverVerification) {
    const result = removeDriverVerification(record.id);
    notify(
      result.ok ? "warn" : "warn",
      result.ok ? `${record.kind} removed from the wallet.` : result.error,
    );
  }

  return (
    <Panel
      title="Ride verification"
      subtitle="Zimbabwe documents checked before you take paid rides"
      action={
        <Tag tone={progress.complete ? "success" : progress.pending ? "warn" : "neutral"}>
          {progress.verified}/{progress.required} verified
        </Tag>
      }
    >
      <div className="verification-progress">
        <span
          className="verification-bar"
          role="progressbar"
          aria-label={`${progress.percent}% of verification documents cleared`}
          aria-valuenow={progress.percent}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <span style={{ width: `${progress.percent}%` }} />
        </span>
        <small>
          {progress.verified} verified · {progress.pending} waiting · {progress.rejected} rejected
        </small>
      </div>

      <div className="mini-record-list">
        {records.map((record) => (
          <div className="mini-record-row" key={record.id}>
            <span>
              <strong>{record.kind}</strong>{" "}
              <small>
                {record.id} · expires {shortDate(record.expiresOn)} · {record.fileName}
              </small>
              {record.note && <small>{record.note}</small>}
              {record.file && (
                <AttachmentLink value={record.file} name={record.fileName} label={record.kind} />
              )}
            </span>
            <span className="chunk-head-actions">
              <Tag
                tone={
                  record.status === "verified"
                    ? "success"
                    : record.status === "rejected"
                      ? "danger"
                      : "warn"
                }
              >
                {record.status}
              </Tag>
              {record.status !== "verified" && (
                <Button size="sm" variant="ghost" onClick={() => remove(record)}>
                  <X />
                  Remove
                </Button>
              )}
            </span>
          </div>
        ))}
        {!records.length && (
          <p className="muted-copy">
            No verification documents yet. Upload your national ID and licence first.
          </p>
        )}
      </div>

      <Button size="sm" variant="outline" className="panel-button" onClick={() => setOpen(true)}>
        <ShieldCheck />
        Upload verification
      </Button>

      <Dialog open={open} onOpenChange={(value) => !value && setOpen(false)}>
        <DialogContent>
          <DialogTitle>Upload a verification document</DialogTitle>
          <DialogDescription>
            Take a clear photo with your camera or upload a photo/PDF. Owner, manager, or support
            review the same wallet before it clears.
          </DialogDescription>
          <Field label="Document">
            <Choice
              label="Verification document"
              value={kind}
              onChange={(value) => setKind(value as DriverVerificationKind)}
              options={driverVerificationKinds.map((item) => ({ value: item, label: item }))}
            />
          </Field>
          <Field label="Expiry date on the document">
            <Input
              type="date"
              value={expiry}
              onChange={(event) => {
                setExpiry(event.target.value);
                setError("");
              }}
            />
          </Field>
          <EvidencePicker
            label="Document photo or PDF"
            allowFiles
            value={file || undefined}
            name={fileName || undefined}
            onChange={(value, name) => {
              setFile(value);
              setFileName(name);
              setError("");
            }}
            hint="Camera capture is supported. Keep the file under 3 MB."
          />
          {error && <p className="form-error">{error}</p>}
          <div className="dialog-actions">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button disabled={!file} onClick={submit}>
              <ShieldCheck />
              Submit for review
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Panel>
  );
}

export function VerificationApprovalsPanel({ notify }: { notify: RideNotify }) {
  const { driverVerifications, drivers, decideDriverVerification } = useDriverState();
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  const pending = driverVerifications.filter((item) => item.status === "pending");

  function verify(id: string) {
    const result = decideDriverVerification(id, "verified");
    notify(
      result.ok ? "success" : "warn",
      result.ok ? `Verification ${id} cleared.` : result.error,
    );
  }

  function reject() {
    if (!rejecting) return;
    const result = decideDriverVerification(rejecting, "rejected", note);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setRejecting(null);
    setNote("");
    setError("");
    notify("warn", `Verification ${rejecting} rejected. The driver sees your note.`);
  }

  return (
    <Panel
      title="Driver verifications"
      subtitle="Zimbabwe documents waiting for review"
      action={
        <Tag tone={pending.length ? "warn" : "success"}>
          {pending.length ? `${pending.length} pending` : "Clear"}
        </Tag>
      }
    >
      {pending.length ? (
        <div className="record-list">
          {pending.map((record) => {
            const driver = drivers.find((item) => item.id === record.driverId);
            return (
              <div className="record-row" key={record.id}>
                <span>
                  <strong>
                    {driver?.name ?? record.driverId} · {record.kind}
                  </strong>{" "}
                  <small>
                    {record.id} · expires {shortDate(record.expiresOn)} · {record.fileName}
                  </small>
                  {record.file && (
                    <AttachmentLink value={record.file} name={record.fileName} label="Document" />
                  )}
                </span>
                <div className="approval-actions">
                  <Button size="sm" onClick={() => verify(record.id)}>
                    <Check />
                    Verify
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setRejecting(record.id);
                      setNote("");
                      setError("");
                    }}
                  >
                    <X />
                    Reject
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="empty-state compact">
          <ShieldCheck />
          <h3>No documents waiting</h3>
          <p>Driver uploads appear here before they are cleared for paid rides.</p>
        </div>
      )}

      <Dialog open={rejecting !== null} onOpenChange={(value) => !value && setRejecting(null)}>
        <DialogContent>
          <DialogTitle>Reject verification {rejecting}</DialogTitle>
          <DialogDescription>
            Say what is wrong so the driver can take a new photo and resubmit.
          </DialogDescription>
          <Textarea
            aria-label="Rejection reason"
            value={note}
            placeholder="The expiry date is not visible…"
            onChange={(event) => {
              setNote(event.target.value);
              setError("");
            }}
          />
          {error && <p className="form-error">{error}</p>}
          <div className="dialog-actions">
            <Button variant="outline" onClick={() => setRejecting(null)}>
              Cancel
            </Button>
            <Button variant="destructive" disabled={!note.trim()} onClick={reject}>
              <X />
              Reject document
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Panel>
  );
}

export function RideHistoryPanel() {
  const { driver, rides } = useDriverState();
  if (!driver) return null;
  const history = rides
    .filter(
      (ride) =>
        ride.driverId === driver.id &&
        (ride.status === "completed" || ride.status === "declined" || ride.status === "cancelled"),
    )
    .slice(0, 10);
  const completed = completedRidesFor(driver.id, rides);

  return (
    <Panel
      title="Recent rides"
      subtitle={`${completed.length} completed in this demo`}
      action={<Tag tone="neutral">{history.length} records</Tag>}
    >
      {history.length ? (
        <div className="ride-history">
          {history.map((ride) => (
            <div className="ride-history-row" key={ride.id}>
              <span>
                <strong>
                  {ride.pickup} → {ride.dropoff}
                </strong>{" "}
                <small>
                  {ride.id} · {ride.requestedAt} · {ride.distanceKm.toFixed(1)} km · {ride.payment}
                </small>
                {ride.cancelReason && <small>{ride.cancelReason}</small>}
              </span>
              <span className="ride-history-meta">
                {ride.status === "completed" ? (
                  <>
                    <strong>{money(rideNet(ride))}</strong>
                    <span className="ride-history-stars" aria-label={`${ride.stars ?? 0} stars`}>
                      <Star aria-hidden="true" />
                      {ride.stars ?? "—"}
                    </span>
                  </>
                ) : (
                  <Tag tone={ride.status === "declined" ? "neutral" : "danger"}>{ride.status}</Tag>
                )}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <p className="muted-copy">No completed or declined rides yet.</p>
      )}
    </Panel>
  );
}

export function EarningsGoalPanel({ notify }: { notify: RideNotify }) {
  const { driver, rides, earningsGoals, setEarningsGoal } = useDriverState();
  const [open, setOpen] = useState(false);
  const [goal, setGoal] = useState(String(earningsGoals[driver?.id ?? ""] ?? 60));
  const [error, setError] = useState("");

  if (!driver) return null;
  const target = earningsGoals[driver.id] ?? 0;
  const earned = completedRidesFor(driver.id, rides).reduce(
    (total, ride) => total + rideNet(ride),
    0,
  );
  const percent = target ? Math.min(100, Math.round((earned / target) * 100)) : 0;
  const remaining = Math.max(0, target - earned);

  function save() {
    const value = Number(goal);
    const result = setEarningsGoal(driver!.id, value);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setOpen(false);
    setError("");
    notify("success", `Daily goal set to ${money(value)}.`);
  }

  return (
    <Panel
      title="Earnings goal"
      subtitle="Your daily target, calculated from completed rides"
      action={<Tag tone={percent >= 100 ? "success" : "info"}>{percent}%</Tag>}
    >
      <div className="goal-hero">
        <span>
          <small>Earned today</small>
          <strong>{money(earned)}</strong>
          <small>
            {target ? `${money(remaining)} to reach ${money(target)}` : "Set a daily target"}
          </small>
        </span>
        <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
          <Target />
          Edit goal
        </Button>
      </div>
      <span
        className="goal-bar"
        role="progressbar"
        aria-label={`${percent}% of daily earnings goal`}
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <span style={{ width: `${percent}%` }} />
      </span>

      <Dialog open={open} onOpenChange={(value) => !value && setOpen(false)}>
        <DialogContent>
          <DialogTitle>Daily earnings goal</DialogTitle>
          <DialogDescription>
            Set the net amount you want to earn from completed rides today.
          </DialogDescription>
          <Field label="Goal (USD)">
            <Input
              inputMode="decimal"
              value={goal}
              onChange={(event) => {
                setGoal(event.target.value.replace(/[^\d.]/g, ""));
                setError("");
              }}
            />
          </Field>
          {error && <p className="form-error">{error}</p>}
          <div className="dialog-actions">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={save}>
              <Target />
              Save goal
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Panel>
  );
}

export function RideDispatchPanel({ notify }: { notify: RideNotify }) {
  const { drivers, rides, requestRideOffer } = useDriverState();
  const online = drivers.filter((driver) => driver.status === "online");
  const live = rides.filter(
    (ride) => ride.status === "accepted" || ride.status === "arrived" || ride.status === "active",
  );
  const offered = rides.filter((ride) => ride.status === "offered");

  return (
    <Panel
      title="Ride desk"
      subtitle="Street-hailing offers and live rides"
      action={<Tag tone={live.length ? "success" : "neutral"}>{live.length} live</Tag>}
    >
      <div className="dispatch-ride-stats">
        <div>
          <span>Online drivers</span>
          <strong>{String(online.length)}</strong>
        </div>
        <div>
          <span>Offers waiting</span>
          <strong>{String(offered.length)}</strong>
        </div>
        <div>
          <span>On trips</span>
          <strong>{String(live.filter((ride) => ride.status === "active").length)}</strong>
        </div>
      </div>

      <div className="dispatch-ride-list">
        {live.map((ride) => {
          const driver = drivers.find((item) => item.id === ride.driverId);
          return (
            <div className="dispatch-ride-row" key={ride.id}>
              <span>
                <strong>
                  {driver?.name ?? ride.driverId} · {ride.dropoff}
                </strong>{" "}
                <small>
                  {ride.id} · {ride.pickup} · {ride.status} · {money(rideGross(ride))}
                </small>
              </span>
              <Tag tone={ride.status === "active" ? "success" : "info"}>{ride.status}</Tag>
            </div>
          );
        })}
        {!live.length && <p className="muted-copy">No live rides right now.</p>}
      </div>

      <div className="dispatch-ride-send">
        {online.slice(0, 4).map((driver) => (
          <Button
            key={driver.id}
            size="sm"
            variant="outline"
            onClick={() => {
              const result = requestRideOffer(driver.id);
              notify(
                result.ok ? "success" : "warn",
                result.ok ? `Offer sent to ${driver.name}.` : result.error,
              );
            }}
          >
            <Zap />
            Send offer · {driver.name}
          </Button>
        ))}
        {!online.length && <p className="muted-copy">No driver is online to receive offers.</p>}
      </div>
    </Panel>
  );
}

export function RideOperationsSummary() {
  const { drivers, rides, cashouts } = useDriverState();
  const live = rides.filter(
    (ride) => ride.status === "accepted" || ride.status === "arrived" || ride.status === "active",
  );
  const offered = rides.filter((ride) => ride.status === "offered");
  const pendingCashouts = cashouts.filter((item) => item.status === "pending");
  const online = drivers.filter((driver) => driver.status === "online");

  return (
    <div className="ride-summary">
      <div>
        <span>
          <Navigation aria-hidden="true" /> Live rides
        </span>
        <strong>{String(live.length)}</strong>
        <small>{offered.length} offers waiting</small>
      </div>
      <div>
        <span>
          <Gauge aria-hidden="true" /> Online drivers
        </span>
        <strong>{String(online.length)}</strong>
        <small>{drivers.length} driver accounts</small>
      </div>
      <div>
        <span>
          <Banknote aria-hidden="true" /> Cashouts
        </span>
        <strong>{String(pendingCashouts.length)}</strong>
        <small>{money(pendingCashouts.reduce((sum, item) => sum + item.amount, 0))} waiting</small>
      </div>
      <div>
        <span>
          <TrendingUp aria-hidden="true" /> Surge peak
        </span>
        <strong>x1.80</strong>
        <small>CBD office rush</small>
      </div>
    </div>
  );
}

export function RideMiniMap() {
  const { rides, drivers } = useDriverState();
  const live = liveRidesForForAll(rides);
  return (
    <div className="ride-mini-map">
      <TileMap
        center={HARARE_CBD}
        zoom={12}
        className="ride-mini-map-tiles"
        ariaLabel="Live ride positions around Harare"
      >
        {(project) =>
          live.map((ride, index) => {
            const zone =
              routePlaceOptions[index % routePlaceOptions.length] ?? routePlaceOptions[0];
            if (!zone) return null;
            const point = project(zone.point);
            const driver = drivers.find((item) => item.id === ride.driverId);
            return (
              <span
                className="ride-mini-pin"
                key={ride.id}
                style={{ left: point.x, top: point.y }}
                title={`${driver?.name ?? ride.driverId} · ${ride.dropoff}`}
              >
                <Navigation aria-hidden="true" />
              </span>
            );
          })
        }
      </TileMap>
      <div className="ride-mini-legend">
        <span>
          <Flame aria-hidden="true" /> {live.length} live
        </span>
        <span>
          <Timer aria-hidden="true" /> Updated just now
        </span>
      </div>
      <ChevronRight aria-hidden="true" className="ride-mini-go" />
    </div>
  );
}

function liveRidesForForAll(rides: RideOffer[]) {
  return rides.filter(
    (ride) => ride.status === "accepted" || ride.status === "arrived" || ride.status === "active",
  );
}
