import "./styles/AnimatedButton.css";

type AnimatedButtonProps = {
    text: string;
    onClick?: () => void;
};

export default function AnimatedButton({ text, onClick }: AnimatedButtonProps) {
    return (
        <div className="animated-button-cta" onClick={onClick}>
            {text}
        </div>
    );
}