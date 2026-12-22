import { describe, expect, it } from "vitest";
import { NO_SERVER_MESSAGE, SERVER_ERROR_MESSAGE, authErrorMessage } from "./auth-errors";

describe("authErrorMessage", () => {
  it("uses the server's own message when there is one", () => {
    const err = { response: { status: 401, data: { message: "Invalid email or password" } } };
    expect(authErrorMessage(err, "fallback")).toBe("Invalid email or password");
  });

  it("uses the screen's fallback for a reply without a message", () => {
    expect(authErrorMessage({ response: { status: 400, data: {} } }, "Wrong code")).toBe(
      "Wrong code",
    );
  });

  it("says the server can't be reached when there is no reply at all", () => {
    // Axios: the request went out but no response came back (server down, offline, CORS).
    expect(
      authErrorMessage({ request: {}, message: "Network Error" }, "Invalid email or password"),
    ).toBe(NO_SERVER_MESSAGE);
    expect(authErrorMessage({ code: "ECONNABORTED" }, "x")).toBe(NO_SERVER_MESSAGE);
  });

  it("says something went wrong on the server for a 5xx without a message", () => {
    expect(
      authErrorMessage({ response: { status: 502, data: "<html>Bad gateway</html>" } }, "x"),
    ).toBe(SERVER_ERROR_MESSAGE);
  });

  it("falls back for anything else", () => {
    expect(authErrorMessage(new Error("boom"), "Try again")).toBe("Try again");
    expect(authErrorMessage(undefined, "Try again")).toBe("Try again");
  });
});
