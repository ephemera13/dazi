import { readSetting, writeSetting } from "@/storage/database";
import { useAppStore } from "@/stores/use-app-store";

jest.mock("@/storage/database", () => ({
  readSetting: jest.fn(),
  writeSetting: jest.fn(),
}));

const readSettingMock = readSetting as jest.MockedFunction<
  typeof readSetting
>;
const writeSettingMock = writeSetting as jest.MockedFunction<
  typeof writeSetting
>;

describe("useAppStore", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useAppStore.setState({
      hydrated: false,
      privacyDecision: "undecided",
      privacyUpdatedAt: null,
    });
  });

  it("hydrates a stored privacy decision", async () => {
    readSettingMock.mockResolvedValue("granted");

    await useAppStore.getState().hydrate();

    expect(useAppStore.getState()).toMatchObject({
      hydrated: true,
      privacyDecision: "granted",
    });
  });

  it("updates and persists the privacy decision", async () => {
    writeSettingMock.mockResolvedValue();

    await useAppStore.getState().setPrivacyDecision("deferred");

    expect(useAppStore.getState().privacyDecision).toBe("deferred");
    expect(writeSettingMock).toHaveBeenCalledWith(
      "privacy_decision",
      "deferred",
    );
  });
});
