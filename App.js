import { useState, useEffect } from "react";
import { FlatList, StyleSheet, View } from "react-native";
import {
  Appbar,
  Button,
  List,
  PaperProvider,
  Switch,
  Text,
  MD3LightTheme as DefaultTheme,
} from "react-native-paper";

import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import * as SQLite from "expo-sqlite";

import myColors from "./assets/colors.json";
import myColorsDark from "./assets/colorsDark.json";

export default function App() {
  const [isSwitchOn, setIsSwitchOn] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [locations, setLocations] = useState([]);

  const db = SQLite.openDatabaseSync("locations.db");

  const [theme, setTheme] = useState({
    ...DefaultTheme,
    myOwnProperty: true,
    colors: myColors.colors,
  });

  // Cria tabela
  function createTable() {
    try {
      db.execSync(`
        CREATE TABLE IF NOT EXISTS locations(
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          latitude REAL,
          longitude REAL
        )
      `);
    } catch (error) {
      console.log(error);
    }
  }

  // Carrega dark mode salvo
  async function loadDarkMode() {
    try {
      const value = await AsyncStorage.getItem("darkMode");

      if (value !== null) {
        setIsSwitchOn(JSON.parse(value));
      }
    } catch (error) {
      console.log(error);
    }
  }

  // Alterna dark mode
  async function onToggleSwitch() {
    try {
      const newValue = !isSwitchOn;

      setIsSwitchOn(newValue);

      await AsyncStorage.setItem(
        "darkMode",
        JSON.stringify(newValue)
      );
    } catch (error) {
      console.log(error);
    }
  }

  // Captura localização
  async function getLocation() {
    setIsLoading(true);

    try {
      const permission =
        await Location.requestForegroundPermissionsAsync();

      if (permission.status !== "granted") {
        alert("Permissão negada");
        setIsLoading(false);
        return;
      }

      const location =
        await Location.getCurrentPositionAsync({});

      const latitude =
        location.coords.latitude;

      const longitude =
        location.coords.longitude;

      db.runSync(
        `
        INSERT INTO locations
        (latitude,longitude)
        VALUES (?,?)
        `,
        [latitude, longitude]
      );

      loadLocations();

    } catch (error) {
      console.log(error);
    }

    setIsLoading(false);
  }

  // Carrega localizações salvas
  async function loadLocations() {
    setIsLoading(true);

    try {
      const result =
        db.getAllSync(
          "SELECT * FROM locations"
        );

      setLocations(result);

    } catch (error) {
      console.log(error);
    }

    setIsLoading(false);
  }

  useEffect(() => {
    createTable();
    loadDarkMode();
    loadLocations();
  }, []);

  useEffect(() => {
    if (isSwitchOn) {
      setTheme({
        ...theme,
        colors: myColorsDark.colors,
      });
    } else {
      setTheme({
        ...theme,
        colors: myColors.colors,
      });
    }
  }, [isSwitchOn]);

  return (
    <PaperProvider theme={theme}>
      <Appbar.Header>
        <Appbar.Content title="My Location" />
      </Appbar.Header>

      <View
        style={{
          backgroundColor: theme.colors.background,
          flex: 1,
        }}
      >
        <View style={styles.containerDarkMode}>
          <Text>Dark Mode</Text>

          <Switch
            value={isSwitchOn}
            onValueChange={onToggleSwitch}
          />
        </View>

        <Button
          style={styles.containerButton}
          icon="map"
          mode="contained"
          loading={isLoading}
          onPress={getLocation}
        >
          Capturar localização
        </Button>

        <FlatList
          style={styles.containerList}
          data={locations}
          keyExtractor={(item) =>
            item.id.toString()
          }
          renderItem={({ item }) => (
            <List.Item
              title={`Localização ${item.id}`}
              description={`Latitude: ${item.latitude} | Longitude: ${item.longitude}`}
            />
          )}
        />
      </View>
    </PaperProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },

  containerDarkMode: {
    margin: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  containerButton: {
    margin: 10,
  },

  containerList: {
    margin: 10,
    height: "100%",
  },
});