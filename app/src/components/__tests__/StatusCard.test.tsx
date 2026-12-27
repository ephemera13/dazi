import {
  fireEvent,
  render,
  screen,
} from "@testing-library/react-native";

import { StatusCard } from "@/components/StatusCard";
import { ThemeProvider } from "@/theme";

describe("StatusCard", () => {
  it("keeps the micro action clickable when an action is provided", async () => {
    const onPress = jest.fn();

    await render(
      <ThemeProvider>
        <StatusCard
          conclusion="恢复一下"
          microAction={{
            title: "走两分钟",
            detail: "轻松走一小圈。",
            durationLabel: "2 分钟",
            onPress,
          }}
          reasons={[
            {
              conclusion: "节奏偏满",
              detail: "今天适合放轻一点。",
            },
            {
              conclusion: "恢复感还可以",
              detail: "短时间低负荷更合适。",
            },
          ]}
        />
      </ThemeProvider>,
    );

    await fireEvent.press(
      screen.getByRole("button", { name: "走两分钟" }),
    );

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("keeps the status card usable without a micro action", async () => {
    await render(
      <ThemeProvider>
        <StatusCard
          conclusion="恢复一下"
          reasons={[
            {
              conclusion: "先恢复",
              detail: "今天先不安排运动建议。",
            },
          ]}
        />
      </ThemeProvider>,
    );

    expect(screen.getByText("恢复一下")).toBeOnTheScreen();
    expect(screen.getByText("先恢复")).toBeOnTheScreen();
  });
});
