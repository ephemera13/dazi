import {
  fireEvent,
  render,
  screen,
} from "@testing-library/react-native";

import { InputBar } from "@/components/InputBar";
import { ThemeProvider } from "@/theme";

describe("InputBar", () => {
  it("supports text entry and voice controls", async () => {
    const onChangeText = jest.fn();
    const onStartVoice = jest.fn();
    const onCancelVoice = jest.fn();
    const { rerender } = await render(
      <ThemeProvider>
        <InputBar
          onChangeText={onChangeText}
          onStartVoice={onStartVoice}
          value=""
        />
      </ThemeProvider>,
    );

    await fireEvent.changeText(
      screen.getByLabelText("约练内容"),
      "想轻松散步",
    );
    expect(onChangeText).toHaveBeenCalledWith("想轻松散步");

    await fireEvent.press(screen.getByLabelText("开始语音输入"));
    expect(onStartVoice).toHaveBeenCalledTimes(1);

    await rerender(
      <ThemeProvider>
        <InputBar
          elapsedSeconds={12}
          mode="listening"
          onCancelVoice={onCancelVoice}
        />
      </ThemeProvider>,
    );

    expect(screen.getByText("00:12")).toBeOnTheScreen();
    await fireEvent.press(screen.getByLabelText("取消语音输入"));
    expect(onCancelVoice).toHaveBeenCalledTimes(1);
  });

  it("shows parsing and inline error states", async () => {
    const { rerender } = await render(
      <ThemeProvider>
        <InputBar mode="parsing" />
      </ThemeProvider>,
    );

    expect(screen.getByText("正在理解…")).toBeOnTheScreen();

    await rerender(
      <ThemeProvider>
        <InputBar error="还没有听清，可以再说一次。" value="" />
      </ThemeProvider>,
    );

    expect(
      screen.getByText("还没有听清，可以再说一次。"),
    ).toBeOnTheScreen();
  });
});
