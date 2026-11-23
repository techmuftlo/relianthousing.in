import "./styles/PillContainer.css";
export default function PillContainer({ text }: { text: string }) {
    return <div className="pill-container">
        {text}
    </div>
}