import "@/components/pages/inner-visuals.css";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { isSupabaseConfigured } from "@/lib/supabase";
import { cooldownRemaining, submitInquiry, validateInquiry } from "@/lib/inquiries";
import { useSection } from "@/lib/content/content";
import { Reveal } from "@/components/motion/SplitReveal";

const inputClass =
  "mt-2 w-full rounded-lg border border-border bg-background px-4 py-3.5 text-base text-foreground outline-none transition-colors placeholder:text-muted-foreground/60 focus:border-primary focus:ring-2 focus:ring-primary/20";

const str = (value: unknown, fallback: string) => (typeof value === "string" && value.trim() ? value : fallback);
const strings = (value: unknown, fallback: string[]) => {
  const list = (Array.isArray(value) ? (value as unknown[]) : [])
    .map((choice) => (typeof choice === "string" ? choice.trim() : ""))
    .filter(Boolean);
  return list.length > 0 ? list : fallback;
};

type Answers = { service: string; budget: string; timeline: string };
const STEPS = ["service", "budget", "timeline", "contact"] as const;
type Step = (typeof STEPS)[number];

function buildMessage(answers: Answers): string {
  return [
    `Service interest: ${answers.service}`,
    `Budget: ${answers.budget}`,
    `Timeline: ${answers.timeline}`,
  ].join("\n");
}

/** One question per screen: a heading and a grid of clickable options. Selecting one auto-advances. */
function OptionStep({
  heading,
  options,
  selected,
  disabled,
  onSelect,
}: {
  heading: string;
  options: string[];
  selected: string;
  disabled: boolean;
  onSelect: (value: string) => void;
}) {
  return (
    <Reveal>
      <h2 className="font-display text-2xl font-bold sm:text-3xl">{heading}</h2>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {options.map((option) => {
          const isSelected = option === selected;
          return (
            <button
              key={option}
              type="button"
              disabled={disabled && !isSelected}
              onClick={() => onSelect(option)}
              className={`rounded-lg border px-5 py-4 text-left text-sm font-medium transition-colors disabled:cursor-default disabled:opacity-60 ${
                isSelected
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border hover:border-primary hover:bg-primary/5"
              }`}
            >
              {option}
            </button>
          );
        })}
      </div>
    </Reveal>
  );
}

export function InquiryForm({ source = "contact-page" }: { source?: string }) {
  // The wording is editable in Admin > Pages & content > Contact page > Inquiry form wording.
  const { data: words } = useSection("inquiry_form");
  const serviceChoices = strings(words["services"], ["Not sure yet"]);
  const budgetChoices = strings(words["budgets"], ["Not sure yet"]);
  const timelineChoices = strings(words["timelines"], ["Not sure yet"]);

  const [step, setStep] = useState<Step>("service");
  const [transitioning, setTransitioning] = useState(false);
  const [answers, setAnswers] = useState<Answers>({ service: "", budget: "", timeline: "" });
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const openedAt = useRef(0);
  const busy = useRef(false);
  // The form is server-rendered, so it is visible before React attaches its submit handler. Until then a
  // click would fall through to the browser's native submit, losing the message and writing the visitor's
  // details into the URL. Keep sending disabled until the handler is attached.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    openedAt.current = Date.now();
    setReady(true);
  }, []);

  const stepIndex = STEPS.indexOf(step);

  function goBack() {
    if (stepIndex > 0) setStep(STEPS[stepIndex - 1]!);
  }

  function selectAnswer(key: keyof Answers, value: string, nextStep: Step) {
    if (transitioning) return;
    setAnswers((old) => ({ ...old, [key]: value }));
    setTransitioning(true);
    window.setTimeout(() => {
      setStep(nextStep);
      setTransitioning(false);
    }, 250);
  }

  async function sendInquiry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return; // ignore double clicks / double Enter
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const field = (key: string) => String(form.get(key) ?? "").trim();
    const values = {
      name: field("name"),
      email: field("email"),
      phone: field("phone"),
      company: "",
      service: answers.service,
      message: buildMessage(answers),
    };

    const found = validateInquiry(values);
    if (!values.phone) found["phone"] ??= "Please add your WhatsApp number.";
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setStatus("idle");
      setErrorMessage("");
      formElement.querySelector<HTMLElement>(`[name="${Object.keys(found)[0]}"]`)?.focus();
      return;
    }
    const wait = cooldownRemaining();
    if (wait > 0) {
      setStatus("error");
      setErrorMessage(
        `Your message was just sent. You can send another in ${Math.ceil(wait / 1000)} seconds.`,
      );
      return;
    }

    busy.current = true;
    setStatus("sending");
    setErrorMessage("");

    if (!isSupabaseConfigured()) {
      // Local/preview builds without Supabase keep the original email-app behaviour.
      const body = [
        `Name: ${values.name}`,
        `Email: ${values.email}`,
        `WhatsApp: ${values.phone}`,
        "",
        values.message,
      ].join("\n");
      window.location.href = `mailto:team@socialadservices.com?subject=${encodeURIComponent(`Project inquiry from ${values.name}`)}&body=${encodeURIComponent(body)}`;
      busy.current = false;
      setStatus("sent");
      return;
    }

    try {
      await submitInquiry({
        ...values,
        subject: `Project inquiry from ${values.name}`,
        source,
        website: field("fax_number_2"),
        elapsedMs: Date.now() - openedAt.current,
        extra: { budget: answers.budget, timeline: answers.timeline },
      });
      formElement.reset();
      setStatus("sent");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Something went wrong. Please try again.",
      );
      setStatus("error");
    } finally {
      busy.current = false;
    }
  }

  function sendAnother() {
    openedAt.current = Date.now();
    setErrors({});
    setStatus("idle");
    setStep("service");
    setAnswers({ service: "", budget: "", timeline: "" });
  }

  return (
    <>
      {status === "sent" ? (
        <div
          role="status"
          aria-live="polite"
          className="recko-contact-form recko-contact-success border border-border bg-surface/45 p-8 text-center sm:p-12"
        >
          <span className="recko-success-check" aria-hidden="true">
            <Check className="size-8" strokeWidth={3} />
          </span>
          <h2 className="mt-6 font-display text-2xl font-bold sm:text-3xl">{str(words["success_title"], "Message received.")}</h2>
          <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">
            {str(words["success_text"], "Thank you. We have your inquiry and will reply personally, usually within one working day.")}
          </p>
          <button
            type="button"
            onClick={sendAnother}
            className="mt-7 inline-flex items-center justify-center gap-2 rounded-full border border-border px-5 py-2.5 text-sm font-medium transition-colors hover:border-primary hover:text-primary"
          >
            {str(words["success_button"], "Send another message")}
          </button>
        </div>
      ) : (
        <form
          onSubmit={sendInquiry}
          method="post"
          noValidate
          className="recko-contact-form border border-border bg-surface/45 p-5 sm:p-8 md:p-10"
        >
          <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden="true">
            <label>
              Leave this field empty
              <input type="text" name="fax_number_2" tabIndex={-1} autoComplete="off" data-lpignore="true" data-1p-ignore="true" />
            </label>
          </div>

          <div className="mb-7">
            <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
              <span>Step {stepIndex + 1} of {STEPS.length}</span>
              {stepIndex > 0 && (
                <button
                  type="button"
                  onClick={goBack}
                  className="inline-flex items-center gap-1 text-primary transition-colors hover:text-primary/80"
                >
                  <ArrowLeft className="size-3.5" />
                  {str(words["back_label"], "Back")}
                </button>
              )}
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-border">
              <div
                className="h-full rounded-full bg-primary transition-all duration-500"
                style={{ width: `${((stepIndex + 1) / STEPS.length) * 100}%` }}
              />
            </div>
          </div>

          {step === "service" && (
            <div className="mb-2">
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">
                {str(words["eyebrow"], "Project inquiry")}
              </p>
            </div>
          )}

          {step === "service" && (
            <OptionStep
              heading={str(words["heading"], "What would you like to make happen?")}
              options={serviceChoices}
              selected={answers.service}
              disabled={transitioning}
              onSelect={(value) => selectAnswer("service", value, "budget")}
            />
          )}

          {step === "budget" && (
            <OptionStep
              heading={str(words["step_budget_heading"], "What's your budget?")}
              options={budgetChoices}
              selected={answers.budget}
              disabled={transitioning}
              onSelect={(value) => selectAnswer("budget", value, "timeline")}
            />
          )}

          {step === "timeline" && (
            <OptionStep
              heading={str(words["step_timeline_heading"], "When do you want to start?")}
              options={timelineChoices}
              selected={answers.timeline}
              disabled={transitioning}
              onSelect={(value) => selectAnswer("timeline", value, "contact")}
            />
          )}

          {step === "contact" && (
            <Reveal>
              <h2 className="font-display text-2xl font-bold sm:text-3xl">
                {str(words["step_contact_heading"], "Almost done — how can we reach you?")}
              </h2>
              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                <label className="text-sm font-medium">
                  Your name
                  <input
                    className={inputClass}
                    type="text"
                    name="name"
                    autoComplete="name"
                    placeholder="Name"
                    maxLength={200}
                    aria-invalid={Boolean(errors["name"])}
                    aria-describedby={errors["name"] ? "err-name" : undefined}
                  />
                  {errors["name"] && (
                    <span id="err-name" role="alert" className="mt-1.5 block text-xs text-red-400">
                      {errors["name"]}
                    </span>
                  )}
                </label>
                <label className="text-sm font-medium">
                  WhatsApp number
                  <input
                    className={inputClass}
                    type="tel"
                    name="phone"
                    autoComplete="tel"
                    placeholder="+92 300 0000000"
                    maxLength={50}
                    aria-invalid={Boolean(errors["phone"])}
                    aria-describedby={errors["phone"] ? "err-phone" : undefined}
                  />
                  {errors["phone"] && (
                    <span id="err-phone" role="alert" className="mt-1.5 block text-xs text-red-400">
                      {errors["phone"]}
                    </span>
                  )}
                </label>
                <label className="text-sm font-medium sm:col-span-2">
                  Email address
                  <input
                    className={inputClass}
                    type="email"
                    name="email"
                    autoComplete="email"
                    placeholder="you@company.com"
                    maxLength={320}
                    aria-invalid={Boolean(errors["email"])}
                    aria-describedby={errors["email"] ? "err-email" : undefined}
                  />
                  {errors["email"] && (
                    <span id="err-email" role="alert" className="mt-1.5 block text-xs text-red-400">
                      {errors["email"]}
                    </span>
                  )}
                </label>
              </div>
              <div className="recko-inquiry-actions mt-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="submit"
                  disabled={!ready || status === "sending"}
                  className="inline-flex disabled:opacity-60 w-fit items-center justify-center gap-3 rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground transition-transform hover:translate-x-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
                >
                  {status === "sending" ? "Sending…" : str(words["submit_label"], "Send inquiry")}
                  <ArrowRight className="size-4" />
                </button>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {str(words["reply_note"], "We reply to every inquiry personally.")}
                </p>
              </div>
            </Reveal>
          )}

          {status === "error" && (
            <p
              className="mt-5 rounded-lg border border-red-400/40 bg-red-500/10 p-3 text-sm text-red-300"
              role="alert"
            >
              {errorMessage}
            </p>
          )}
        </form>
      )}
    </>
  );
}
