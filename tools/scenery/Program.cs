// Paints the worlds behind the casual mode's cards with the game's code: each layer as raw RGBA (not premultiplied) and
// worlds.json with the rest of each world. tools/scenery.sh makes the pictures of play/content/scenery from them.
using System;
using System.IO;
using System.Linq;
using System.Text.Json;
using System.Threading.Tasks;
using Microsoft.Xna.Framework;
using MegaWordSearch.Model;
using MegaWordSearch.UI;

string folder = args[0];
int[] Rgb(Color color) => new int[] { color.R, color.G, color.B };
SceneryWorld[] worlds = FeedWorlds.Ids.Select(SceneryWorlds.Make).ToArray();
Parallel.ForEach(worlds, new ParallelOptions { MaxDegreeOfParallelism = Math.Max(1, Environment.ProcessorCount / 2) }, world => {
    for (int i = 0; i < world.Layers.Length; i++) {
        SceneryLayer layer = world.Layers[i];
        var canvas = new SceneCanvas(SceneryWorlds.TileWidth, layer.Height, layer.Scale);
        layer.Paint(canvas);
        var bytes = new byte[canvas.Pixels.Length * 4];
        for (int at = 0; at < canvas.Pixels.Length; at++) {
            Color color = canvas.Pixels[at];
            float whole = color.A == 0 ? 0 : 255f / color.A;
            bytes[4 * at] = (byte)Math.Min(255, color.R * whole);
            bytes[4 * at + 1] = (byte)Math.Min(255, color.G * whole);
            bytes[4 * at + 2] = (byte)Math.Min(255, color.B * whole);
            bytes[4 * at + 3] = color.A;
        }
        File.WriteAllBytes(Path.Combine(folder, $"{world.Id}-{i}_{canvas.Columns}x{canvas.Rows}.rgba"), bytes);
    }
});
var data = new {
    tileWidth = SceneryWorlds.TileWidth,
    worlds = worlds.Select(world => new {
        id = world.Id, skyTop = Rgb(world.SkyTop), skyLow = Rgb(world.SkyLow), mist = Rgb(world.Mist), stars = world.Stars,
        sky = world.Sky.ToString(), motes = world.Motes.ToString(), moteCount = world.MoteCount, moteColors = world.MoteColors.Select(Rgb),
        layers = world.Layers.Select(layer => new { top = layer.Top, height = layer.Height, step = layer.Step, drift = layer.Drift, foot = Rgb(layer.Foot) }),
    }),
};
File.WriteAllText(Path.Combine(folder, "worlds.json"), JsonSerializer.Serialize(data));

namespace MegaWordSearch.Model {
    // The worlds' names are not needed.
    static class Strings {
        public static string Tr(string text) => text;
    }
}

namespace MegaWordSearch.UI {
    // The cats theme's (UI/Theme.cs).
    static class Theme {
        public static readonly Color Background = new Color(0x10, 0x24, 0x3F);
        public static readonly Color Panel = new Color(0x1A, 0x32, 0x52);
    }
}
