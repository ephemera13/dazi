import { Text, View } from "react-native";
import { Card } from "@/components/Card";
import { Chip, useStyles } from "../components/UI";
import { scenarios } from "./mockData";
import { useDemo } from "./useDemo";

const labels = {
  success: "正常",
  empty: "空数据",
  loading: "慢加载",
  error: "网络错误",
  timeout: "超时",
  invalid: "字段缺失",
};
/** 在本地演示入口内切换，普通房间不会读取演示场景。 */
export function DemoPanel({ weekly = false }: { weekly?: boolean }) {
  const { read, write, single, change } = useDemo();
  const s = useStyles();
  return (
    <Card style={s.card}>
      <Text style={s.head}>本地演示 · 页面数据</Text>
      <View style={s.row}>
        {scenarios.map((key) => (
          <Chip
            key={key}
            label={labels[key]}
            selected={read === key}
            onPress={() => change({ read: key })}
          />
        ))}
      </View>
      {weekly ? (
        <View style={s.row}>
          {[false, true].map((value) => (
            <Chip
              key={String(value)}
              label={value ? "仅一次运动" : "常规周"}
              selected={single === value}
              onPress={() => change({ single: value, read: "success" })}
            />
          ))}
        </View>
      ) : (
        <>
          <Text style={s.head}>提交结果</Text>
          <View style={s.row}>
            {scenarios.map((key) => (
              <Chip
                key={key}
                label={key === "empty" ? "空响应" : labels[key]}
                selected={write === key}
                onPress={() => change({ write: key })}
              />
            ))}
          </View>
        </>
      )}
    </Card>
  );
}
