export type SignupActionState = {
  step: "request-code" | "confirm" | "complete";
  email: string;
  message?: string;
  error?: string;
};

export type LoginActionState = {
  error?: string;
};

export type LogoutActionState = {
  error?: string;
};

export type TopicActionState = {
  error?: string;
};

export type CommentActionState = {
  error?: string;
  success?: string;
};
