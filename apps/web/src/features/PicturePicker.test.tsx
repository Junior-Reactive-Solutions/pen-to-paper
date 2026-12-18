import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PicturePicker } from "./PicturePicker";

const file = () => new File(["x"], "c.png", { type: "image/png" });

describe("PicturePicker", () => {
  it("says plainly that a picture can be added", () => {
    render(<PicturePicker label="Cover picture" onPick={async () => {}} />);
    expect(screen.getByText("Choose a picture")).toBeInTheDocument();
    expect(screen.getByLabelText("Cover picture")).toBeInTheDocument();
    expect(screen.getByText(/PNG, JPEG or WebP/)).toBeInTheDocument();
  });

  it("hands over a chosen file", async () => {
    const onPick = vi.fn(async () => {});
    render(<PicturePicker label="Cover picture" onPick={onPick} />);
    fireEvent.change(screen.getByLabelText("Cover picture"), { target: { files: [file()] } });
    await waitFor(() => expect(onPick).toHaveBeenCalledOnce());
  });

  it("accepts a dropped file", async () => {
    const onPick = vi.fn(async () => {});
    render(<PicturePicker label="Cover picture" onPick={onPick} />);
    fireEvent.drop(screen.getByText("Choose a picture"), { dataTransfer: { files: [file()] } });
    await waitFor(() => expect(onPick).toHaveBeenCalledOnce());
  });

  it("shows the reason when the picture is refused", async () => {
    render(
      <PicturePicker
        label="Cover picture"
        onPick={async () => {
          throw new Error("That picture is over 8 MB.");
        }}
      />,
    );
    fireEvent.change(screen.getByLabelText("Cover picture"), { target: { files: [file()] } });
    expect(await screen.findByRole("alert")).toHaveTextContent("over 8 MB");
  });

  it("offers to change the picture once there is one", () => {
    render(<PicturePicker label="Cover picture" currentUrl="/x.png" onPick={async () => {}} />);
    expect(screen.getByText("Change the picture")).toBeInTheDocument();
  });
});
