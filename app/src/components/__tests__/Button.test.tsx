import {
  fireEvent,
  render,
  screen,
} from "@testing-library/react-native";

import { Button } from "@/components/Button";
import { ThemeProvider } from "@/theme";

describe("Button", () => {
  it("calls onPress for an enabled button", async () => {
    const onPress = jest.fn();
    await render(
      <ThemeProvider>
        <Button label="发起约练" onPress={onPress} />
      </ThemeProvider>,
    );

    await fireEvent.press(
      screen.getByRole("button", { name: "发起约练" }),
    );
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("does not call onPress while disabled or loading", async () => {
    const onPress = jest.fn();
    const { rerender } = await render(
      <ThemeProvider>
        <Button disabled label="暂不可用" onPress={onPress} />
      </ThemeProvider>,
    );

    const disabledButton = screen.getByRole("button", {
      name: "暂不可用",
    });
    expect(disabledButton).toBeDisabled();
    await fireEvent.press(disabledButton);

    await rerender(
      <ThemeProvider>
        <Button label="正在准备" loading onPress={onPress} />
      </ThemeProvider>,
    );

    const loadingButton = screen.getByRole("button", {
      name: "正在准备",
    });
    expect(loadingButton).toBeDisabled();
    expect(loadingButton).toBeBusy();
    await fireEvent.press(loadingButton);
    expect(onPress).not.toHaveBeenCalled();
  });
});
