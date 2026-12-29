class PropulsionMonitor:

    def __init__(self):

        self.motor_temperature = 25.0

    def update(self, throttle_percent, speed_knots):

        throttle = max(
            -100.0,
            min(100.0, throttle_percent)
        )

        load = abs(throttle) / 100.0

        # Fictional equipment instrumentation

        rpm = throttle * 12.0
        power = 100.0 * load ** 2
        torque_index = load * 100.0

        temperature = 25.0 + 50.0 * load ** 2

        if throttle > 0:
            direction = "FORWARD"

        elif throttle < 0:
            direction = "REVERSE"

        else:
            direction = "STOPPED"

        if load >= 0.9:
            condition = "HIGH LOAD"

        elif load > 0:
            condition = "RUNNING"

        else:
            condition = "STANDBY"

        return {
            "motor_rpm": round(rpm, 1),
            "throttle_percent": round(throttle, 2),
            "speed_knots": round(speed_knots, 3),
            "power_kw": round(power, 2),
            "torque_index_percent": round(
                torque_index, 2
            ),
            "motor_temperature_c": round(
                temperature, 2
            ),
            "direction": direction,
            "condition": condition
        }
