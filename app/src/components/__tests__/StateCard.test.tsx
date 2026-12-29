import {
  act,
  render,
  screen,
} from "@testing-library/react-native";

import { StateCard } from "@/components/StateCard";
import { ThemeProvider } from "@/theme";

describe("StateCard", () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it("reveals the longer loading explanation after two seconds", async () => {
    jest.useFakeTimers();
    await render(
      <ThemeProvider>
        <StateCard
          description="正在整理与今天有关的少量信息。"
          kind="loading"
          loadingDetail="需要再等一会儿，页面结构会保留，不会遮住其他内容。"
          title="正在准备"
        />
      </ThemeProvider>,
    );

    expect(
      screen.queryByText(
        "需要再等一会儿，页面结构会保留，不会遮住其他内容。",
      ),
    ).toBeNull();

    await act(() => {
      jest.advanceTimersByTime(2000);
    });

    expect(
      screen.getByText(
        "需要再等一会儿，页面结构会保留，不会遮住其他内容。",
      ),
    ).toBeOnTheScreen();
  });

  it("keeps reassuring record copy in recoverable errors", async () => {
    await render(
      <ThemeProvider>
        <StateCard
          description="请稍后再试一次。"
          kind="error"
          title="暂时没连上"
        />
      </ThemeProvider>,
    );

    expect(
      screen.getByText("记录仍在。请稍后再试一次。"),
    ).toBeOnTheScreen();
  });
});
